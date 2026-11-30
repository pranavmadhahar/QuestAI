"""Expose authenticated Google Drive OAuth endpoints for internal services."""

import logging
import secrets

from fastapi import APIRouter, Depends, Header, HTTPException
from pydantic import BaseModel

from src.config.settings import INTERNAL_SERVICE_TOKEN

from core.mcp_oauth_flow import (
    start_google_drive_oauth,
    complete_google_drive_oauth,
    disconnect_google_drive,
    is_google_drive_connected,
)

logger = logging.getLogger(__name__)

router = APIRouter(prefix="/oauth", tags=["OAuth"])


async def require_internal_service(
    token: str | None = Header(
        default=None,
        alias="x-internal-service-token",
    ),
):
    """Authenticate requests originating from trusted internal services."""

    expected_token = INTERNAL_SERVICE_TOKEN

    if not expected_token:
        raise HTTPException(
            status_code=500,
            detail="Internal service authentication is not configured.",
        )

    if not token or not secrets.compare_digest(token, expected_token):
        raise HTTPException(
            status_code=403,
            detail="Invalid internal service credentials.",
        )


class OAuthCallbackRequest(BaseModel):
    """Represent the authorization code and state returned by Google."""

    code: str
    state: str


@router.get("/google-drive/status")
async def google_drive_connection_status(
    user_id: int = Header(alias="x-user-id"),
    _: None = Depends(require_internal_service),
):
    """Return the authenticated user's Google Drive connection status."""

    if user_id <= 0:
        raise HTTPException(status_code=400, detail="Invalid user ID.")

    try:
        connected = await is_google_drive_connected(user_id)

        return {"connected": connected}

    except Exception:
        logger.exception("Failed to check Google Drive connection status")
        raise HTTPException(
            status_code=500,
            detail="Unable to check Google Drive connection status.",
        )


@router.post("/google-drive/start")
async def start_google_drive_connection(
    user_id: int = Header(alias="x-user-id"),
    _: None = Depends(require_internal_service),
):
    """Initiate Google Drive OAuth authorization for an authenticated user."""

    if user_id <= 0:
        raise HTTPException(status_code=400, detail="Invalid user ID.")

    try:
        return await start_google_drive_oauth(user_id)

    except TimeoutError:
        raise HTTPException(
            status_code=504,
            detail="Timed out starting Google Drive authorization.",
        )

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except Exception:
        logger.exception("Failed to start Google Drive authorization")
        raise HTTPException(
            status_code=500,
            detail="Unable to start Google Drive authorization.",
        )


@router.post("/google-drive/callback")
async def google_drive_oauth_callback(
    payload: OAuthCallbackRequest,
    _: None = Depends(require_internal_service),
):
    """Complete Google Drive OAuth authorization using the returned callback."""

    try:
        result = await complete_google_drive_oauth(
            code=payload.code,
            state=payload.state,
        )

        return {
            **result,
            "message": "Google Drive authorization completed.",
        }

    except ValueError as error:
        raise HTTPException(status_code=400, detail=str(error))

    except TimeoutError:
        raise HTTPException(
            status_code=504,
            detail="Google Drive authorization timed out.",
        )

    except Exception:
        logger.exception("Failed to complete Google Drive authorization")
        raise HTTPException(
            status_code=500,
            detail="Unable to complete Google Drive authorization.",
        )


@router.delete("/google-drive")
async def disconnect_google_drive_connection(
    user_id: int = Header(alias="x-user-id"),
    _: None = Depends(require_internal_service),
):
    """Disconnect a user's Google Drive account and remove stored credentials."""

    if user_id <= 0:
        raise HTTPException(status_code=400, detail="Invalid user ID.")

    try:
        return await disconnect_google_drive(user_id)

    except Exception:
        logger.exception("Failed to disconnect Google Drive")
        raise HTTPException(
            status_code=500,
            detail="Unable to disconnect Google Drive.",
        )
