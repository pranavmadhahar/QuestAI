"""Manage per-user Google Drive OAuth flows and MCP tool connections."""

import asyncio
import time
from dataclasses import dataclass
from urllib.parse import parse_qs, urlparse

from langchain_mcp_adapters.client import MultiServerMCPClient
from mcp.client.auth import OAuthClientProvider
from mcp.shared.auth import OAuthClientMetadata

from core.oauth_storage import (
    create_oauth_storage,
    delete_credentials,
    get_tokens,
)

from src.config.settings import (
    GOOGLE_DRIVE_MCP_URL,
    GOOGLE_DRIVE_MCP_RESOURCE_URL,
    MCP_OAUTH_CALLBACK_URL,
)


SERVER_KEY = "google_drive"

GOOGLE_DRIVE_SCOPES = [
    "https://www.googleapis.com/auth/drive",
    "https://www.googleapis.com/auth/documents",
    "https://www.googleapis.com/auth/spreadsheets",
    "https://www.googleapis.com/auth/presentations",
]

OAUTH_TIMEOUT = 300
AUTHORIZATION_START_TIMEOUT = 60
CALLBACK_COMPLETION_TIMEOUT = 120
PENDING_FLOW_MAX_AGE = 600

# Track active OAuth authorization flows by their SDK-generated state.
pending_flows = {}
pending_flows_lock = asyncio.Lock()

@dataclass
class PendingOAuthFlow:
    """Store the user, callback, and background task for a pending OAuth flow."""

    user_id: int
    callback: asyncio.Future
    created_at: float
    task: asyncio.Task | None = None

async def _cancel_oauth_task(task: asyncio.Task | None):
    if task is None:
        return

    if not task.done():
        task.cancel()

    try:
        await task
    except (asyncio.CancelledError, Exception):
        pass


def get_google_drive_mcp_url():
    if not GOOGLE_DRIVE_MCP_URL:
        raise RuntimeError("GOOGLE_DRIVE_MCP_URL is not configured.")

    return GOOGLE_DRIVE_MCP_URL.rstrip("/")


def get_google_drive_mcp_resource_url():
    if not GOOGLE_DRIVE_MCP_RESOURCE_URL:
        raise RuntimeError(
            "GOOGLE_DRIVE_MCP_RESOURCE_URL is not configured."
        )

    return GOOGLE_DRIVE_MCP_RESOURCE_URL


def get_mcp_callback_url():
    if not MCP_OAUTH_CALLBACK_URL:
        raise RuntimeError("MCP_OAUTH_CALLBACK_URL is not configured.")

    return MCP_OAUTH_CALLBACK_URL


def create_oauth_metadata():
    return OAuthClientMetadata(
        client_name="QuestAI",
        redirect_uris=[get_mcp_callback_url()],
        token_endpoint_auth_method="none",
        grant_types=["authorization_code", "refresh_token"],
        response_types=["code"],
        scope=" ".join(GOOGLE_DRIVE_SCOPES),
    )


async def _remove_flow(state: str):
    async with pending_flows_lock:
        return pending_flows.pop(state, None)

# Remove expired authorization flows and cancel their background tasks.
async def _cleanup_expired_flows():
    now = time.monotonic()
    expired = []
    async with pending_flows_lock:
        for state, flow in list(pending_flows.items()):
            if now - flow.created_at > PENDING_FLOW_MAX_AGE:
                expired.append(pending_flows.pop(state))

    for flow in expired:
        await _cancel_oauth_task(flow.task)


async def _remove_flows_for_callback(callback_future):
    async with pending_flows_lock:
        states = [
            state
            for state, flow in pending_flows.items()
            if flow.callback is callback_future
        ]

        for state in states:
            pending_flows.pop(state, None)


async def start_google_drive_oauth(user_id: int):
    """Start Google Drive authorization for a user and return the authorization URL if required."""

    if not isinstance(user_id, int) or user_id <= 0:
        raise ValueError("A valid user ID is required.")

    await _cleanup_expired_flows()

    loop = asyncio.get_running_loop()
    authorization_url_future = loop.create_future()
    callback_future = loop.create_future()

    # Capture the SDK-generated OAuth state and register the pending authorization flow.
    async def redirect_handler(url: str):
        parsed_url = urlparse(url)
        state_values = parse_qs(parsed_url.query).get("state")

        if not state_values:
            raise RuntimeError("OAuth authorization URL has no state.")

        state = state_values[0]

        flow = PendingOAuthFlow(
            user_id=user_id,
            callback=callback_future,
            created_at=time.monotonic(),
            task=oauth_task,
        )

        async with pending_flows_lock:
            if state in pending_flows:
                raise RuntimeError("Duplicate OAuth state received.")

            pending_flows[state] = flow

        if not authorization_url_future.done():
            authorization_url_future.set_result(url)

    async def callback_handler():
        return await callback_future

    storage = create_oauth_storage(user_id, SERVER_KEY)

    provider = OAuthClientProvider(
        server_url=get_google_drive_mcp_resource_url(),
        client_metadata=create_oauth_metadata(),
        storage=storage,
        redirect_handler=redirect_handler,
        callback_handler=callback_handler,
        timeout=OAUTH_TIMEOUT,
    )

    client = MultiServerMCPClient({
        SERVER_KEY: {
            "transport": "streamable_http",
            "url": get_google_drive_mcp_url(),
            "auth": provider,
        }
    })

    oauth_task = asyncio.create_task(client.get_tools())

    try:
        done, _ = await asyncio.wait(
            {oauth_task, authorization_url_future},
            timeout=AUTHORIZATION_START_TIMEOUT,
            return_when=asyncio.FIRST_COMPLETED,
        )

        if not done:
            raise TimeoutError(
                "Timed out while starting Google Drive authorization."
            )

        if oauth_task in done:
            await oauth_task
            return {"status": "already_connected"}

        return {
            "status": "authorization_required",
            "authorization_url": authorization_url_future.result(),
        }

    except BaseException:
        await _cancel_oauth_task(oauth_task)
        await _remove_flows_for_callback(callback_future)
        raise


async def complete_google_drive_oauth(code: str, state: str):
    """Complete a pending OAuth flow and verify that the user's credentials were saved."""

    if not code or not state:
        raise ValueError("OAuth code and state are required.")

    async with pending_flows_lock:
        flow = pending_flows.get(state)

    if flow is None:
        raise ValueError("Invalid or expired OAuth state.")

    if time.monotonic() - flow.created_at > PENDING_FLOW_MAX_AGE:
        await _remove_flow(state)

        await _cancel_oauth_task(flow.task)

        raise ValueError("OAuth authorization flow has expired.")

    if flow.callback.done():
        raise ValueError("OAuth callback has already been received.")

    if flow.task is None:
        raise RuntimeError("OAuth authorization task is unavailable.")

    flow.callback.set_result((code, state))

    try:
        await asyncio.wait_for(
            flow.task,
            timeout=CALLBACK_COMPLETION_TIMEOUT,
        )

        tokens = await get_tokens(flow.user_id, SERVER_KEY)

        if tokens is None:
            raise RuntimeError(
                "OAuth completed, but no credentials were saved."
            )

        return {"status": "connected"}

    finally:
        await _remove_flow(state)


async def get_google_drive_tools(user_id: int):
    """Initialize the user's authenticated Google Drive MCP tools."""

    if not isinstance(user_id, int) or user_id <= 0:
        raise ValueError("A valid user ID is required.")

    tokens = await get_tokens(user_id, SERVER_KEY)

    if tokens is None:
        raise ValueError(
            "Google Drive is not connected. Please connect your account first."
        )

    storage = create_oauth_storage(user_id, SERVER_KEY)

    provider = OAuthClientProvider(
        server_url=get_google_drive_mcp_url(),
        client_metadata=create_oauth_metadata(),
        storage=storage,
        timeout=OAUTH_TIMEOUT,
    )

    client = MultiServerMCPClient({
        SERVER_KEY: {
            "transport": "streamable_http",
            "url": get_google_drive_mcp_url(),
            "auth": provider,
        }
    })

    return await client.get_tools()


async def is_google_drive_connected(user_id: int) -> bool:
    """Check whether a user has stored Google Drive OAuth credentials."""

    if not isinstance(user_id, int) or user_id <= 0:
        raise ValueError("A valid user ID is required.")

    tokens = await get_tokens(user_id, SERVER_KEY)

    return tokens is not None


async def disconnect_google_drive(user_id: int):
    """Cancel the user's pending OAuth flows and remove their stored credentials."""

    if not isinstance(user_id, int) or user_id <= 0:
        raise ValueError("A valid user ID is required.")

    states_to_remove = []

    async with pending_flows_lock:
        for state, flow in list(pending_flows.items()):
            if flow.user_id == user_id:
                states_to_remove.append(
                    pending_flows.pop(state)
                )

    for flow in states_to_remove:
        await _cancel_oauth_task(flow.task)

    await delete_credentials(user_id, SERVER_KEY)

    return {"status": "disconnected"}
