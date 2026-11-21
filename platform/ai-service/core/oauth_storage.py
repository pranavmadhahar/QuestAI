"""Persist encrypted, user-specific OAuth credentials for MCP connections."""

import json
from types import SimpleNamespace

import psycopg
from cryptography.fernet import Fernet
from mcp.shared.auth import OAuthToken, OAuthClientInformationFull

from src.config.settings import DATABASE_URL, MCP_OAUTH_ENCRYPTION_KEY


# Encryption
def get_fernet():
    """Create a Fernet instance using the configured encryption key."""

    if not MCP_OAUTH_ENCRYPTION_KEY:
        raise RuntimeError("MCP_OAUTH_ENCRYPTION_KEY is not configured.")

    return Fernet(MCP_OAUTH_ENCRYPTION_KEY.encode())


def encrypt_data(data) -> bytes:
    serialized = data.model_dump_json()
    return get_fernet().encrypt(serialized.encode())


def decrypt_data(encrypted_data: bytes) -> dict:
    decrypted = get_fernet().decrypt(encrypted_data)
    return json.loads(decrypted)


# OAuth tokens
async def get_tokens(user_id: int, server_key: str) -> OAuthToken | None:
    """Retrieve and decrypt a user's OAuth tokens for an MCP server."""

    async with await psycopg.AsyncConnection.connect(DATABASE_URL) as conn:
        async with conn.cursor() as cur:
            await cur.execute(
                """
                SELECT tokens
                FROM common.mcp_oauth_credentials
                WHERE user_id = %s AND server_key = %s
                """,
                (user_id, server_key),
            )
            row = await cur.fetchone()

    if not row or row[0] is None:
        return None

    return OAuthToken.model_validate(decrypt_data(row[0]))


async def set_tokens(
    user_id: int,
    server_key: str,
    tokens: OAuthToken,
) -> None:
    """Encrypt and persist a user's OAuth tokens for an MCP server."""

    encrypted = encrypt_data(tokens)

    async with await psycopg.AsyncConnection.connect(DATABASE_URL) as conn:
        await conn.execute(
            """
            INSERT INTO common.mcp_oauth_credentials
                (user_id, server_key, tokens)
            VALUES (%s, %s, %s)
            ON CONFLICT (user_id, server_key)
            DO UPDATE SET
                tokens = EXCLUDED.tokens,
                updated_at = NOW()
            """,
            (user_id, server_key, encrypted),
        )


# OAuth client information
async def get_client_info(
    user_id: int,
    server_key: str,
) -> OAuthClientInformationFull | None:
    """Retrieve and decrypt a user's OAuth client information."""

    async with await psycopg.AsyncConnection.connect(DATABASE_URL) as conn:

        async with conn.cursor() as cur:
            await cur.execute(
                """
                SELECT client_info
                FROM common.mcp_oauth_credentials
                WHERE user_id = %s AND server_key = %s
                """,
                (user_id, server_key),
            )
            row = await cur.fetchone()

    if not row or row[0] is None:
        return None

    return OAuthClientInformationFull.model_validate(
        decrypt_data(row[0])
    )


async def set_client_info(
    user_id: int,
    server_key: str,
    client_info: OAuthClientInformationFull,
) -> None:
    """Encrypt and persist a user's OAuth client information."""

    encrypted = encrypt_data(client_info)

    async with await psycopg.AsyncConnection.connect(DATABASE_URL) as conn:
        await conn.execute(
            """
            INSERT INTO common.mcp_oauth_credentials
                (user_id, server_key, client_info)
            VALUES (%s, %s, %s)
            ON CONFLICT (user_id, server_key)
            DO UPDATE SET
                client_info = EXCLUDED.client_info,
                updated_at = NOW()
            """,
            (user_id, server_key, encrypted),
        )


# Delete credentials
async def delete_credentials(user_id: int, server_key: str) -> None:
    """Delete a user's stored OAuth credentials for an MCP server."""

    async with await psycopg.AsyncConnection.connect(DATABASE_URL) as conn:
        await conn.execute(
            """
            DELETE FROM common.mcp_oauth_credentials
            WHERE user_id = %s AND server_key = %s
            """,
            (user_id, server_key),
        )


# Adapter for OAuthClientProvider
def create_oauth_storage(user_id: int, server_key: str):
    """Create user-scoped storage callbacks for the MCP OAuth provider."""

    if not isinstance(user_id, int) or user_id <= 0:
        raise ValueError("MCP OAuth requires a valid user ID.")
    return SimpleNamespace(
        get_tokens=lambda: get_tokens(user_id, server_key),
        set_tokens=lambda tokens: set_tokens(user_id, server_key, tokens),
        get_client_info=lambda: get_client_info(user_id, server_key),
        set_client_info=lambda client_info: set_client_info(
            user_id, server_key, client_info
        ),
    )
