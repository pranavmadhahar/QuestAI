# MCP Integrations

## 1. Overview

QuestAI uses the Model Context Protocol (MCP) to connect its AI service to external tools and services.

MCP provides a standard interface through which the AI service can discover and invoke tools without implementing every integration directly.

QuestAI uses a hybrid MCP architecture:
- **Stdio transport:** Local MCP servers run as subprocesses inside the AI-service container.
- **Streamable HTTP transport:** Remote MCP servers are accessed over HTTP.
- **Dynamic per-user HTTP connections:** Google Drive uses OAuth authorization specific to each authenticated user.

The MCP client is maintained separately under `platform/mcp/client`, while QuestAI-specific MCP server implementations are maintained under `platform/mcp/server`.

## 2. Architecture

### MCP Client

The reusable Python MCP client is located at:

`platform/mcp/client/`

It uses `MultiServerMCPClient` from LangChain MCP Adapters to connect to configured MCP servers and retrieve their available tools.

The initialization process:

1. Loads the MCP server configuration.
2. Establishes connections using the configured transports.
3. Discovers tools exposed by the servers.
4. Builds a named tool registry using server-prefixed tool names.
5. Returns the discovered tools and registry to the AI service.

The `tool_name_prefix=True` setting helps prevent naming conflicts between tools from different servers.

### MCP Server Organization

QuestAI maintains its own MCP server implementations separately from the client:

- `platform/mcp/server/math/`
- `platform/mcp/server/filesystem/`
- `platform/mcp/server/knowledgegraph/`

These directories separate the server implementations logically. They do not necessarily represent separate deployment containers.

## 3. MCP Transports and Configured Integrations

QuestAI uses different transports depending on how each MCP server is hosted.

| MCP Server | Transport | Purpose |
|---|---|---|
| Math | Stdio | Mathematical operations |
| Filesystem | Stdio | Manage StudyQuest domains, files and notes |
| Knowledge Graph / Memory | Stdio | Persistent knowledge storage |
| Fetch | Stdio | Retrieve webpage content |
| arXiv | Stdio | Search academic research |
| Wikipedia | Stdio | Retrieve encyclopedic information |
| YouTube | Stdio | Search and retrieve video information |
| Sequential Thinking | Stdio | Structured reasoning support |
| Task Manager | Stdio | Task management |
| Tavily | Streamable HTTP | Web search |
| GitHub | Streamable HTTP | Repository and code research |
| Google Drive | Streamable HTTP | Access a user's connected Drive |

The configured server list is maintained in:

`platform/mcp/client/src/questai_mcp_client/config.py`

The AI-service Docker image includes the MCP client and the local server implementations required by the stdio integrations. These servers are launched as subprocesses rather than independent application containers.

Tavily and GitHub are remote HTTP integrations. Their API credentials are supplied through environment variables.

**Note:** Server configuration and tool discovery do not mean every discovered tool is automatically exposed to the main agent. The AI service explicitly selects and wraps the tools used by its workflows.

## 4. Tool Registry and AI-Service Integration

The AI service organizes discovered MCP tools by their server prefixes.

For example:
- `filesystem_create_domain`
- `filesystem_get_domains`
- `youtube_*`
- `github_*`

This grouping is implemented in:

`platform/ai-service/tool_registry/tool_sets.py`

The registry makes it possible to select tools from individual MCP servers instead of passing every discovered tool to every agent.

The main agent currently receives:
- Context-aware filesystem wrapper tools.
- Study workflow tool.
- Test workflow tool.
- YouTube research tool.
- GitHub research tool.
- Google Drive tool.
- Knowledge Graph memory tools.

The YouTube and GitHub tools invoke their respective MCP-backed workflows. The filesystem tools are wrapped to inject the authenticated user's identity from the LangGraph runtime context.

This keeps the main agent's interface focused on application capabilities rather than exposing raw MCP tools indiscriminately.

## 5. Filesystem MCP Integration

The QuestAI filesystem MCP server is implemented using FastMCP.

Location:

`platform/mcp/server/filesystem/`

It exposes tools for managing:

**Domains and subdomains**
- Create, retrieve, update and delete domains.
- Create, retrieve, update and delete subdomains.
- Retrieve the user's domain hierarchy.

**Files**
- Retrieve domain files and contents.
- Upload and copy files into domains.
- Delete files.

**Notes**
- Create, retrieve, update and delete notes.
- Upload a saved note into a domain.
- Generate a PDF download for a note.

### Backend Communication

The filesystem MCP server does not directly manage the application's database.

Instead, it communicates with the Express backend through internal REST API endpoints.

The request includes:
- `x-internal-service-token` to authenticate the internal service request.
- `x-user-id` to identify the user whose resources are being accessed.

The backend URL and internal service token are supplied through environment variables.

### User Context and Authorization

The MCP tools accept a user ID, but the main agent does not rely on the LLM to determine that identity.

QuestAI's wrapper tools retrieve the authenticated user's ID from `StudyQuestContext` and inject it into the underlying MCP tool call.

This prevents the model from choosing an arbitrary user ID when accessing application resources.

Guest sessions without an authenticated user cannot use operations that require user-owned domains, files or notes.

## 6. Knowledge Graph MCP Integration

QuestAI includes the Knowledge Graph MCP server under:

`platform/mcp/server/knowledgegraph/`

It is a Node.js-based MCP server that supports persistent knowledge storage using a graph of:

- Entities
- Relations
- Observations
- Tags

The server is configured to use PostgreSQL rather than its default SQLite storage.

Its connection string is constructed from the AI service's database environment variables.

This allows the knowledge graph to use PostgreSQL infrastructure already present in QuestAI instead of introducing another database.

The server is launched through stdio as a subprocess of the AI-service container.

## 7. Google Drive MCP Integration

Google Drive is handled differently from the other integrations because each user must authorize access to their own Google Drive account.

QuestAI uses a separate Google Drive MCP server, deployed as its own Docker container and accessed by the AI service over Streamable HTTP.

### OAuth Authorization Flow

The integration follows this sequence:

1. The user selects **Connect Google Drive** in the frontend.
2. The frontend requests authorization through the Express backend.
3. Express forwards the request to the AI service, including the authenticated user ID and internal service authentication.
4. The AI service initializes an OAuth client for the Google Drive MCP server.
5. The OAuth provider generates an authorization URL.
6. The user authorizes QuestAI through Google's consent screen.
7. Google redirects to the Express callback endpoint with the authorization code and state.
8. Express forwards the callback information to the AI service.
9. The AI service validates the pending OAuth flow and completes token exchange.
10. The resulting credentials are stored securely in PostgreSQL.

### Per-User Credential Storage

Google Drive credentials are stored in:

`common.mcp_oauth_credentials`

The records are associated with:
- `user_id`
- `server_key`

OAuth tokens and client information are encrypted before being stored using Fernet encryption.

The encryption key is supplied through `MCP_OAUTH_ENCRYPTION_KEY`.

When the main agent receives a Google Drive request:

1. It obtains the authenticated user ID from `StudyQuestContext`.
2. It retrieves that user's stored OAuth credentials.
3. It creates an OAuth provider for that user.
4. It connects to the Google Drive MCP server.
5. It discovers the tools available through that authenticated connection.
6. It executes the requested operations through the discovered tools.

Google Drive is therefore not initialized as a shared, statically authenticated MCP connection. Its tools are retrieved dynamically using the current user's authorization.

Unauthenticated users cannot access Google Drive.

### Disconnecting Google Drive

When a user disconnects Google Drive, the AI service deletes the corresponding OAuth credentials for that user and server key.

This does not affect credentials belonging to other users.

## 8. Deployment Architecture

The MCP components are deployed according to their runtime requirements.

**Inside the AI-service container:**
- MCP Python client.
- Math MCP server.
- Filesystem MCP server.
- Knowledge Graph MCP server.
- Other configured stdio MCP subprocesses.

**Separate container:**
- Google Drive MCP server.

**Remote HTTP services:**
- Tavily MCP.
- GitHub MCP.

The AI service communicates with the Google Drive MCP container through its internal Docker network URL.

MCP does not introduce a separate container for every integration. Local stdio servers run within the AI-service container, while independently hosted services are accessed over HTTP.

## 9. Environment Configuration

MCP integrations depend on environment variables for their database connections, internal service authentication, remote API credentials, and OAuth configuration.

Important variables include:

- `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, `DB_PASSWORD`
- `BACKEND_URL`
- `INTERNAL_SERVICE_TOKEN`
- `TAVILY_API_KEY`
- `GITHUB_PERSONAL_ACCESS_TOKEN`
- `YOUTUBE_API_KEY`
- `GOOGLE_DRIVE_MCP_URL`
- `MCP_OAUTH_CALLBACK_URL`
- `MCP_OAUTH_ENCRYPTION_KEY`

Actual values belong in environment files or deployment secrets and must not be committed to source control.

See [Environment Variables](environment-variables.md) for the complete configuration reference.

## 10. Security Considerations

QuestAI applies the following security measures to its MCP integrations:

- Remote API credentials are supplied through environment variables.
- Internal filesystem operations require an internal service token.
- User-specific operations derive the user ID from authenticated runtime context.
- Guest sessions cannot access user-specific resources requiring authentication.
- Google Drive OAuth credentials are stored encrypted in PostgreSQL.
- Google Drive authorization is resolved separately for each authenticated user.
- The filesystem MCP restricts local file access to explicitly allowed directories.

MCP tools provide capabilities to the AI agent, but application-level authentication and authorization remain the responsibility of QuestAI's backend and integration layers.