from pathlib import Path
from dotenv import load_dotenv
import os

BASE_DIR = Path(__file__).resolve().parents[3]

load_dotenv(BASE_DIR / ".env")

DB_URI = (
    f"postgresql://{os.getenv('DB_USER')}:{os.getenv('DB_PASSWORD')}"
    f"@{os.getenv('DB_HOST')}:{os.getenv('DB_PORT')}/{os.getenv('DB_NAME')}"
)


print("TAVILY KEY LOADED:", bool(os.getenv("TAVILY_API_KEY")))
print("TAVILY DEFAULTS:", os.getenv("DEFAULT_PARAMETERS"))

SERVERS = {
    "math": {
        "transport": "stdio",
        "command": "/home/pranav/Den/QuestAI/platform/mcp/venv/bin/uv",
        "args": [
            "run",
            "fastmcp",
            "run",
            "src/questai_math_mcp_server/main.py",
        ],
        "cwd": "/home/pranav/Den/QuestAI/platform/mcp/server/math",
    },
    "filesystem": {
        "transport": "stdio",
        "command": "/home/pranav/Den/QuestAI/platform/mcp/venv/bin/uv",
        "args": [
            "run",
            "python",
            "-m",
            "filesystem.main"
        ],
        "cwd": "/home/pranav/Den/QuestAI/platform/mcp/server/filesystem"
    },
    "fetch": {
        "transport": "stdio",
        "command": "uvx",
        "args": ["mcp-server-fetch"]
    },
    "memory": {
        "transport": "stdio",
        "command": "node",
        "args": [
            "/home/pranav/Den/QuestAI/platform/mcp/server/knowledgegraph/dist/index.js"
        ],
        "env": {
            "KNOWLEDGEGRAPH_STORAGE_TYPE": "postgresql",
            "KNOWLEDGEGRAPH_CONNECTION_STRING": DB_URI
        }
    },
    "arxiv": {
        "transport": "stdio",
        "command": "uvx",
        "args": ["arxiv-mcp-server"],
    },
    "tavily": {
        "transport": "stdio",
        "command": "npx",
        "args": [
            "-y",
            "tavily-mcp@latest"
        ],
        "env": {
            "TAVILY_API_KEY": os.getenv("TAVILY_API_KEY"),
            "DEFAULT_PARAMETERS": os.getenv("DEFAULT_PARAMETERS"),
            "NODE_OPTIONS": f"--require={BASE_DIR}/client/scripts/force-ipv4.cjs"
        }
    },
    "wikipedia": {
        "transport": "stdio",
        "command": "uvx",
        "args": ["wikipedia-mcp"],
    },
    "youtube": {
        "transport": "stdio",
        "command": "npx",
        "args": [
            "-y",
            "@coyasong/youtube-mcp-server@latest"
        ],
        "env": {
            "YOUTUBE_API_KEY": os.getenv("YOUTUBE_API_KEY")
        }
    },
    "github": {
        "transport": "stdio",
        "command": "docker",
        "args": [
            "run",
            "-i",
            "--rm",
            "-e",
            "GITHUB_PERSONAL_ACCESS_TOKEN",
            "ghcr.io/github/github-mcp-server"
        ],
        "env": {
            "GITHUB_PERSONAL_ACCESS_TOKEN": os.getenv("GITHUB_PERSONAL_ACCESS_TOKEN")
        }
    },
    "google_drive": {
        "transport": "stdio",
        "command": "npx",
        "args": [
            "-y",
            "@piotr-agier/google-drive-mcp",
        ],
        "env": {
            "GOOGLE_DRIVE_OAUTH_CREDENTIALS": os.getenv(
                "GOOGLE_DRIVE_OAUTH_CREDENTIALS"
            ),
            "GOOGLE_DRIVE_MCP_TOKEN_PATH": os.getenv(
                "GOOGLE_DRIVE_MCP_TOKEN_PATH"
            ),
        },
    },
    "sequential_thinking": {
        "transport": "stdio",
        "command": "npx",
        "args": [
            "-y",
            "@modelcontextprotocol/server-sequential-thinking",
        ],
    },
    "todo": {
        "transport": "stdio",
        "command": "npx",
        "args": [
            "-y",
            "@blizzy/mcp-task-manager"
        ]
    }

}
