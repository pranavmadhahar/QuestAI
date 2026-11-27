"""Configure MCP server locations, dependencies, and connection settings."""

import os
from pathlib import Path
from urllib.parse import quote

from dotenv import load_dotenv

# Resolve the MCP project root and individual server directories.
BASE_DIR = Path(__file__).resolve().parents[3]

SERVER_DIR = BASE_DIR / "server"

MATH_DIR = SERVER_DIR / "math"
FILESYSTEM_DIR = SERVER_DIR / "filesystem"
KNOWLEDGEGRAPH_DIR = SERVER_DIR / "knowledgegraph"

# Load shared environment configuration.
load_dotenv(BASE_DIR / ".env")

# Read and validate PostgreSQL connection settings.
db_user = os.getenv("DB_USER")
db_password = os.getenv("DB_PASSWORD")
db_host = os.getenv("DB_HOST")
db_port = os.getenv("DB_PORT")
db_name = os.getenv("DB_NAME")

required_db_settings = {
    "DB_USER": db_user,
    "DB_PASSWORD": db_password,
    "DB_HOST": db_host,
    "DB_PORT": db_port,
    "DB_NAME": db_name,
}

missing_settings = [
    name for name, value in required_db_settings.items()
    if not value
]

if missing_settings:
    raise RuntimeError(
        f"Missing database configuration: {', '.join(missing_settings)}"
    )

# Construct the PostgreSQL connection URL with URL-encoded credentials.
DB_URI = (
    f"postgresql://{quote(db_user, safe='')}:{quote(db_password, safe='')}"
    f"@{db_host}:{db_port}/{quote(db_name, safe='')}"
)

# Define MCP server launch commands and connection configurations.
SERVERS = {
    "math": {
        "transport": "stdio",
        "command": "uv",
        "args": [
            "run",
            "fastmcp",
            "run",
            "src/questai_math_mcp_server/main.py",
        ],
        "cwd": str(MATH_DIR),
    },
    "filesystem": {
        "transport": "stdio",
        "command": "uv",
        "args": [
            "run",
            "python",
            "-m",
            "filesystem.main"
        ],
        "cwd": str(FILESYSTEM_DIR),
        "env": {
            "INTERNAL_SERVICE_TOKEN": os.environ["INTERNAL_SERVICE_TOKEN"],
            "BACKEND_URL": os.environ["BACKEND_URL"],
        },
    },
    "fetch": {
        "transport": "stdio",
        "command": "uvx",
        "args": [
            "--from", "mcp-server-fetch==2026.11.11",
            "mcp-server-fetch",
        ],
    },
    "memory": {
        "transport": "stdio",
        "command": "node",
        "args": [
            str(KNOWLEDGEGRAPH_DIR / "dist" / "index.js")
        ],
        "env": {
            "KNOWLEDGEGRAPH_STORAGE_TYPE": "postgresql",
            "KNOWLEDGEGRAPH_CONNECTION_STRING": DB_URI
        }
    },
    "arxiv": {
        "transport": "stdio",
        "command": "uvx",
        "args": [
            "--from", "arxiv-mcp-server==0.8.2",
            "arxiv-mcp-server",
        ],
    },
    "tavily": {
        "transport": "streamable_http",
        "url": "https://mcp.tavily.com/mcp/",
        "headers": {
            "Authorization": f"Bearer {os.getenv('TAVILY_API_KEY')}",
            "DEFAULT_PARAMETERS": os.getenv("DEFAULT_PARAMETERS", "{}"),
        },
    },
    "wikipedia": {
        "transport": "stdio",
        "command": "uvx",
        "args": [
            "--from", "wikipedia-mcp==2.0.1",
            "wikipedia-mcp",
        ],
    },
    "youtube": {
        "transport": "stdio",
        "command": "npx",
        "args": [
            "-y",
            "@coyasong/youtube-mcp-server@2.0.0",
        ],
        "env": {
            "YOUTUBE_API_KEY": os.getenv("YOUTUBE_API_KEY")
        },
    },
    "github": {
        "transport": "streamable_http",
        "url": "https://api.githubcopilot.com/mcp/",
        "headers": {
            "Authorization": f"Bearer {os.getenv('GITHUB_PERSONAL_ACCESS_TOKEN')}",
        },
    },
    "sequential_thinking": {
        "transport": "stdio",
        "command": "npx",
        "args": [
            "-y",
            "@modelcontextprotocol/server-sequential-thinking@2.1.1",
        ],
    },
    "todo": {
        "transport": "stdio",
        "command": "npx",
        "args": [
            "-y",
            "@blizzy/mcp-task-manager@0.12.1",
        ],
    },

}
