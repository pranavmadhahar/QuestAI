"""Load and validate AI-service configuration from environment variables."""

import os
from pathlib import Path
from urllib.parse import quote

from dotenv import load_dotenv


PROJECT_ROOT = Path(__file__).resolve().parents[2]

load_dotenv(PROJECT_ROOT / ".env")


DB_HOST = os.getenv("DB_HOST")
DB_PORT = int(os.getenv("DB_PORT", "5432"))
DB_NAME = os.getenv("DB_NAME")
DB_USER = os.getenv("DB_USER")
DB_PASSWORD = os.getenv("DB_PASSWORD")

# Internal service authentication and OAuth encryption.
INTERNAL_SERVICE_TOKEN = os.getenv("INTERNAL_SERVICE_TOKEN")
MCP_OAUTH_ENCRYPTION_KEY = os.getenv("MCP_OAUTH_ENCRYPTION_KEY")

# Google Drive MCP and OAuth callback configuration.
GOOGLE_DRIVE_MCP_URL = os.getenv("GOOGLE_DRIVE_MCP_URL")
GOOGLE_DRIVE_MCP_RESOURCE_URL = os.getenv("GOOGLE_DRIVE_MCP_RESOURCE_URL")
MCP_OAUTH_CALLBACK_URL = os.getenv("MCP_OAUTH_CALLBACK_URL")

# Validate the environment variables required to start the AI service.
required = {
    "DB_HOST": DB_HOST,
    "DB_NAME": DB_NAME,
    "DB_USER": DB_USER,
    "DB_PASSWORD": DB_PASSWORD,
}

missing = [key for key, value in required.items() if not value]

if missing:
    raise RuntimeError(
        f"Missing required environment variables: {', '.join(missing)}"
    )

# Build the PostgreSQL connection URL with URL-encoded credentials.
DATABASE_URL = (
    f"postgresql://{quote(DB_USER, safe='')}:"
    f"{quote(DB_PASSWORD, safe='')}"
    f"@{DB_HOST}:{DB_PORT}/{DB_NAME}"
)
