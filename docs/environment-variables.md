# Environment Variables

QuestAI uses environment variables to configure application services, infrastructure connections, authentication, external integrations, and deployment settings.

Sensitive values such as API keys, passwords, OAuth credentials, and encryption keys must be configured through environment files and must never be committed to version control.

## 1. Environment Configuration

QuestAI uses two environment configuration approaches.

### Local Development

During local development, each component maintains its own environment file:

| Component | Environment file |
|---|---|
| Frontend | `platform/frontend/.env` |
| Backend | `platform/backend/.env` |
| AI Service | `platform/ai-service/.env` |
| MCP | `platform/mcp/.env` |
| RAG Worker | `platform/rag-worker/.env` |

Each component provides a corresponding `.env.example` file containing the required variable names and example values.

Create the actual environment file by copying the example:

```bash
cp .env.example .env
```

Run this command from the respective component directory.

Replace placeholder values with your own credentials and configuration.

### Docker Deployment

For Docker deployment, environment variables are maintained centrally in:

```text
deployment/.env
```

The deployment directory also contains a `.env.example` file.

Docker Compose uses this configuration to supply values to individual containers. Variables are passed to containers through the Compose service configuration; the presence of a variable in the central file does not automatically expose it to every container.

Local development and deployment use different connection addresses and storage paths. Configure the appropriate values for each environment.

## 2. Backend Environment Variables

Location: `platform/backend/.env`

### Application

| Variable | Description |
|---|---|
| `NODE_ENV` | Application environment, such as `development` or `production`. |
| `PORT` | Port on which the Express backend listens. |
| `FRONTEND_URL` | Frontend origin used for application communication and CORS configuration. |

### PostgreSQL

| Variable | Description |
|---|---|
| `DB_HOST` | PostgreSQL hostname. |
| `DB_PORT` | PostgreSQL port. |
| `DB_NAME` | Database name. |
| `DB_USER` | Database username. |
| `DB_PASSWORD` | Database password. |

### Authentication

| Variable | Description |
|---|---|
| `JWT_SECRET` | Secret used for signing and verifying JWTs. |
| `INTERNAL_SERVICE_TOKEN` | Shared secret used for authentication between trusted internal services. |

Generate strong random secrets:

```bash
openssl rand -hex 32
```

The `INTERNAL_SERVICE_TOKEN` must have the same value in the backend and other components that authenticate using this token.

### Google OAuth

| Variable | Description |
|---|---|
| `GOOGLE_CLIENT_ID` | Google OAuth application client ID. |
| `GOOGLE_CLIENT_SECRET` | Google OAuth application client secret. |
| `GOOGLE_CALLBACK_URL` | Backend OAuth callback URL registered with Google. |

Create OAuth credentials through Google Cloud Console and configure the authorized redirect URI to match the callback URL.

### GitHub OAuth

| Variable | Description |
|---|---|
| `GITHUB_CLIENT_ID` | GitHub OAuth application client ID. |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth application client secret. |
| `GITHUB_CALLBACK_URL` | Backend OAuth callback URL registered with GitHub. |

Create an OAuth application through GitHub Developer Settings and configure its callback URL.

### Email

| Variable | Description |
|---|---|
| `SMTP_USER` | SMTP authentication username. |
| `SMTP_PASS` | SMTP authentication password or provider-specific app password. |
| `SENDER_EMAIL` | Email address used as the sender. |

Configure these values using credentials from your chosen email provider.

### File Storage

| Variable | Description |
|---|---|
| `STUDYQUEST_STORAGE_ROOT` | Absolute directory path used to store uploaded StudyQuest files. |

Example for local development:

```env
STUDYQUEST_STORAGE_ROOT=/home/your_username/Den/QuestAI/storage/studyquest/users
```

The backend creates and manages user-specific directories under this root.

### External Services

| Variable | Description |
|---|---|
| `AI_SERVICE_URL` | Base URL of the FastAPI AI service. |
| `RABBITMQ_URL` | RabbitMQ connection URL. |

Local development examples:

```env
AI_SERVICE_URL=http://127.0.0.1:8000
RABBITMQ_URL=amqp://localhost:5672
```

## 3. Frontend Environment Variables

Location: `platform/frontend/.env`

| Variable | Description |
|---|---|
| `VITE_BACKEND_URL` | URL of the Express backend used by the frontend. |

Local development example:

```env
VITE_BACKEND_URL=http://localhost:4000
```

The `VITE_` prefix is required by Vite to expose the variable to frontend application code.

**Important:** Variables exposed through the `VITE_` prefix are included in the client-side application bundle. Never store secrets, API keys, passwords, or private credentials in frontend environment variables.

The production frontend uses the same-origin application configuration baked into its image. It does not require a separate frontend environment file in the Docker Compose deployment.

## 4. AI Service Environment Variables

Location: `platform/ai-service/.env`

### OpenAI

| Variable | Description |
|---|---|
| `OPENAI_API_KEY` | API key used to access OpenAI models. |

Obtain an API key from the OpenAI platform.

### LangSmith Observability

| Variable | Description |
|---|---|
| `LANGSMITH_TRACING` | Enables or disables LangSmith tracing (`true` or `false`). |
| `LANGSMITH_API_KEY` | LangSmith API key. |
| `LANGSMITH_PROJECT` | LangSmith project name used to organise traces. |

Obtain the API key from LangSmith. Tracing can be disabled by setting `LANGSMITH_TRACING=false`.

These variables are supported by both local AI service configuration and the Docker deployment. Docker Compose passes them into the AI service container from deployment/.env.

### PostgreSQL

The AI service uses the shared PostgreSQL database.

Configure the following variables using the database credentials:

- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`

### Internal Service Authentication

| Variable | Description |
|---|---|
| `INTERNAL_SERVICE_TOKEN` | Shared secret used for trusted internal service authentication. |

Generate a strong random secret using:

```bash
openssl rand -hex 32
```

Use the same value as the backend wherever this authentication mechanism is required.

### Google Drive OAuth Integration

| Variable | Description |
|---|---|
| `MCP_OAUTH_ENCRYPTION_KEY` | Encryption key used to protect stored OAuth credentials. |
| `MCP_OAUTH_CALLBACK_URL` | Express backend callback endpoint used for Google Drive OAuth. |

Generate the encryption key using:

```bash
openssl rand -base64 32
```

This generates a cryptographically secure 32-byte key encoded in Base64.

The expected configuration is a Base64-encoded value representing exactly 32 decoded bytes (256 bits).

Example:

```env
MCP_OAUTH_ENCRYPTION_KEY=your_base64_encoded_32_byte_key
```

Do not reuse example keys or commit generated keys to version control. Keep the key consistent wherever the application needs to decrypt credentials encrypted with it.

Example callback URL for local development:

```env
MCP_OAUTH_CALLBACK_URL=http://localhost:4000/api/oauth/google-drive/callback
```

### Google Drive MCP Server

| Variable | Description |
|---|---|
| `GOOGLE_DRIVE_MCP_URL` | URL of the Google Drive MCP HTTP server. |

Local development example:

```env
GOOGLE_DRIVE_MCP_URL=http://localhost:3100/mcp
```

In Docker deployment, the Compose configuration supplies the internal service URL:

```text
http://google-drive-mcp:3100/mcp
```

## 5. MCP Environment Variables

Location: `platform/mcp/.env`

### OpenAI (Optional)

| Variable | Description |
|---|---|
| `OPENAI_API_KEY` | OpenAI API key for standalone MCP testing and experimentation with components that use OpenAI. |

This variable is optional for normal MCP client initialization within the AI service. It is included to support independent testing of MCP components and test scripts that require OpenAI access.

### External Integrations

| Variable | Description |
|---|---|
| `TAVILY_API_KEY` | API key for Tavily search integration. |
| `DEFAULT_PARAMETERS` | Default parameters used by Tavily search. |
| `YOUTUBE_API_KEY` | API key for YouTube integration. |
| `GITHUB_PERSONAL_ACCESS_TOKEN` | GitHub personal access token used for authenticated GitHub operations. |

Obtain the respective credentials from the service providers.

Example default Tavily parameters:

```env
DEFAULT_PARAMETERS="{\"include_images\": false, \"max_results\": 5, \"search_depth\": \"advanced\"}"
```

### Google Drive MCP Credentials

| Variable | Description |
|---|---|
| `GOOGLE_DRIVE_OAUTH_CREDENTIALS` | Absolute path to the Google OAuth client credentials JSON file. |
| `GOOGLE_DRIVE_MCP_TOKEN_PATH` | Path where the Google Drive MCP server stores OAuth token data. |

Google Drive OAuth credentials must be created through Google Cloud Console and downloaded locally.

Example local paths:

```env
GOOGLE_DRIVE_OAUTH_CREDENTIALS=/home/your_username/.config/google-drive-mcp/gcp-oauth.keys.json
GOOGLE_DRIVE_MCP_TOKEN_PATH=/home/your_username/.config/google-drive-mcp/tokens.json
```

Ensure the required directories exist and the relevant process has permission to read or write the files.

These paths describe the local standalone MCP configuration. They are separate from the Team Mode configuration used by the deployed Google Drive MCP server.

### PostgreSQL

The MCP Knowledge Graph integration uses PostgreSQL.

Configure the following variables using the shared database credentials:

- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`

### Internal Service Authentication

| Variable | Description |
|---|---|
| `INTERNAL_SERVICE_TOKEN` | Shared secret used for internal service authentication where required. |

Generate the token using:

```bash
openssl rand -hex 32
```

Configure the same value in the Express backend wherever this authentication mechanism is used.

## 6. RAG Worker Environment Variables

Location: `platform/rag-worker/.env`

### PostgreSQL

The RAG worker uses the shared PostgreSQL database.

Configure:

- `DB_HOST`
- `DB_PORT`
- `DB_NAME`
- `DB_USER`
- `DB_PASSWORD`

### File Storage

| Variable | Description |
|---|---|
| `STUDYQUEST_STORAGE_ROOT` | Absolute path to the uploaded-file storage directory. |

Local development example:

```env
STUDYQUEST_STORAGE_ROOT=/home/your_username/Den/QuestAI/storage/studyquest/users
```

**Important:** The backend and RAG worker must access the same physical storage directory. The RAG worker needs access to uploaded files when processing jobs received through RabbitMQ.

For Docker deployment, both containers mount the shared persistent storage directory at the same container path:

```text
/app/storage/studyquest/users
```

## 7. Docker Deployment Configuration

Location: `deployment/.env`

Docker deployment uses a central environment file. The following variables are consumed by the current Docker Compose configuration.

### PostgreSQL

| Variable | Description |
|---|---|
| `DB_NAME` | PostgreSQL database name. |
| `DB_USER` | PostgreSQL username. |
| `DB_PASSWORD` | PostgreSQL password. |

### RabbitMQ

| Variable | Description |
|---|---|
| `RABBITMQ_USER` | RabbitMQ username. |
| `RABBITMQ_PASSWORD` | RabbitMQ password. |

Compose constructs the internal RabbitMQ connection URL using these credentials.

### Backend

| Variable | Description |
|---|---|
| `JWT_SECRET` | Secret used for signing and verifying JWTs. |
| `INTERNAL_SERVICE_TOKEN` | Shared internal service authentication token. |
| `GOOGLE_CLIENT_ID` | Google OAuth application client ID. |
| `GOOGLE_CLIENT_SECRET` | Google OAuth application client secret. |
| `GOOGLE_CALLBACK_URL` | Google OAuth callback URL. |
| `GITHUB_CLIENT_ID` | GitHub OAuth application client ID. |
| `GITHUB_CLIENT_SECRET` | GitHub OAuth application client secret. |
| `GITHUB_CALLBACK_URL` | GitHub OAuth callback URL. |
| `SMTP_USER` | SMTP authentication username. |
| `SMTP_PASS` | SMTP authentication password. |
| `SENDER_EMAIL` | Sender email address. |
| `FRONTEND_URL` | Public frontend origin. |

The backend's production port, Node environment, AI service URL, and storage path are configured directly in Docker Compose.

### AI Service

| Variable | Description |
|---|---|
| `OPENAI_API_KEY` | OpenAI API key. |
| `INTERNAL_SERVICE_TOKEN` | Shared internal service authentication token. |
| `MCP_OAUTH_ENCRYPTION_KEY` | Encryption key for stored Google Drive OAuth credentials. |
| `MCP_OAUTH_CALLBACK_URL` | Backend callback URL for Google Drive OAuth. |
| `TAVILY_API_KEY` | Tavily API key. |
| `DEFAULT_PARAMETERS` | Default Tavily search parameters. |
| `GITHUB_PERSONAL_ACCESS_TOKEN` | GitHub personal access token. |
| `YOUTUBE_API_KEY` | YouTube API key. |
| `LANGSMITH_TRACING` | Enables or disables LangSmith tracing. Set to true to enable tracing in the deployed AI service. |
| `LANGSMITH_API_KEY` | LangSmith API key used to authenticate tracing requests. |
| `LANGSMITH_PROJECT` | LangSmith project name used to organise traces. |

The AI service's PostgreSQL connection settings and Google Drive MCP internal service URL are supplied directly through Compose.

### Google Drive MCP Team Mode

The deployed Google Drive MCP server uses Team Mode configuration for its OAuth integration.

| Variable | Description |
|---|---|
| `GOOGLE_DRIVE_MCP_CLIENT_ID` | OAuth client ID used by the Google Drive MCP server. |
| `GOOGLE_DRIVE_MCP_CLIENT_SECRET` | OAuth client secret used by the Google Drive MCP server. |
| `GOOGLE_DRIVE_MCP_SCOPES` | OAuth scopes requested by the server. |
| `MCP_TEAM_MODE` | Enables or disables Team Mode. Defaults to `true` in Compose. |
| `MCP_TEAM_ISSUER_URL` | Public issuer URL used by the Team Mode OAuth configuration. Required by Compose. |
| `MCP_TEAM_STORE` | Team Mode credential store type. Defaults to `file` in Compose. |
| `GOOGLE_DRIVE_MCP_RESOURCE_URL` | Resource URL advertised by the Google Drive MCP server. Required by Compose. |

Configure the issuer and resource URLs using the actual public URLs expected by the Google Drive MCP Team Mode integration. They must match the URLs used by the deployed OAuth and protected-resource configuration.

Do not substitute internal Docker service URLs for public issuer or resource identifiers unless the integration explicitly requires them.

The Team Mode credential store uses the persistent Docker volume mounted at `/data`. Preserve this volume when updating or recreating containers; it contains application state.

### Optional and Compose-Defaulted Variables

Some deployment variables are optional or have defaults in Docker Compose:

| Variable | Description |
|---|---|
| `MCP_OAUTH_ENCRYPTION_KEY` | Optional encryption key for stored OAuth credentials. |
| `MCP_OAUTH_CALLBACK_URL` | Optional Google Drive OAuth callback configuration. |
| `TAVILY_API_KEY` | Optional Tavily integration credential. |
| `DEFAULT_PARAMETERS` | Defaults to `{}` when not provided. |
| `GITHUB_PERSONAL_ACCESS_TOKEN` | Optional GitHub integration credential. |
| `YOUTUBE_API_KEY` | Optional YouTube integration credential. |
| `GOOGLE_DRIVE_MCP_SCOPES` | Optional OAuth scope configuration. |
| `MCP_TEAM_MODE` | Defaults to `true`. |
| `MCP_TEAM_STORE` | Defaults to `file`. |

### Container Networking

Containers communicate using the service names and internal ports defined in Docker Compose.

| Connection | Local development | Docker deployment |
|---|---|---|
| PostgreSQL | `localhost` | `postgres:5432` |
| RabbitMQ | `localhost` | `rabbitmq:5672` |
| Backend | `localhost:4000` | `backend:4000` |
| AI Service | `localhost:8000` | `ai-service:8000` |
| Google Drive MCP | `localhost:3100` | `google-drive-mcp:3100` |

The public application traffic enters through Caddy, which forwards requests to the frontend container. The frontend's Nginx configuration handles application-level routing to the backend and Google Drive MCP server.

### Persistent Storage

Docker Compose manages persistent storage for PostgreSQL, RabbitMQ, RAG model cache, Google Drive MCP Team Mode data, file handoff, and Caddy.

The StudyQuest uploaded-file directory is bind-mounted from the deployment host into both the backend and RAG worker containers:

```text
Host:      storage/studyquest/users
Container: /app/storage/studyquest/users
```

The container storage paths are configured directly in Compose rather than through environment variables.

## 8. Security Considerations

Follow these practices when managing environment variables:

1. Never commit actual `.env` files, API keys, passwords, OAuth secrets, or encryption keys to version control.
2. Commit `.env.example` files containing placeholders and non-sensitive default values only.
3. Generate strong, cryptographically secure random values for application secrets and encryption keys.
4. Use matching internal service tokens wherever services share an authentication mechanism.
5. Never expose secrets through frontend environment variables. Variables prefixed with `VITE_` are exposed to client-side code.
6. Restrict access to OAuth credentials, encryption keys, and token-storage files.
7. Use separate credentials and secrets for development and production environments.
8. Disable tracing and external integrations that are not required for a particular environment.
9. Preserve persistent volumes containing database data, OAuth state, and other application data when recreating containers.

## 9. Configuration Checklist

Before running QuestAI, verify the following:

- [ ] Each component has its own local `.env` file for local development.
- [ ] All required values have been populated.
- [ ] OpenAI and external integration API keys are configured where required.
- [ ] Google and GitHub OAuth applications are configured.
- [ ] Internal service tokens match across the relevant services.
- [ ] The OAuth encryption key has the required Base64 format and decoded length.
- [ ] Google Drive OAuth credential and token paths are valid for local standalone MCP usage.
- [ ] Google Drive MCP Team Mode credentials and public URLs are configured for Docker deployment.
- [ ] PostgreSQL connection settings are correct.
- [ ] RabbitMQ connection settings are correct.
- [ ] Backend and RAG worker use the same file storage directory.
- [ ] Docker deployment variables are configured separately in `deployment/.env`.
- [ ] Required persistent Docker volumes are preserved.
- [ ] Actual environment files and secrets are excluded from Git.
