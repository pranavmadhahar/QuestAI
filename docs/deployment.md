# Deployment

## 1. Overview

QuestAI uses Docker and Docker Compose to package and run its application services and supporting infrastructure.

The deployment consists of:

- Caddy reverse proxy and HTTPS entry point.
- React frontend served through Nginx.
- Node.js/Express backend.
- FastAPI AI service.
- Python RAG worker.
- Google Drive MCP server.
- PostgreSQL database with pgvector.
- RabbitMQ message broker.

Docker Compose manages the services, their configuration, networking, dependencies, and persistent storage.

The deployment configuration is maintained under:

`deployment/`

## 2. Deployment Architecture

### Application Services

| Service | Technology | Responsibility |
|---|---|---|
| Caddy | Caddy 2 | Public HTTPS entry point and reverse proxy |
| Frontend | React + Nginx | Serve the application and proxy API/WebSocket requests |
| Backend | Node.js + Express | Authentication, APIs, WebSockets and application coordination |
| AI Service | FastAPI + LangGraph | AI agent, workflows, MCP client and streaming |
| RAG Worker | Python | Process uploaded documents and generate embeddings |
| Google Drive MCP | Node.js MCP server | Provide Google Drive integration over HTTP |

Caddy handles public HTTPS traffic for the QuestAI domain and forwards requests to the frontend Nginx server. Nginx serves the React application and routes API, WebSocket and Google Drive MCP requests to their respective services.

### Infrastructure Services

| Service | Technology | Responsibility |
|---|---|---|
| PostgreSQL | PostgreSQL 17 + pgvector | Application data, embeddings, OAuth credentials and LangGraph checkpoints |
| RabbitMQ | RabbitMQ 4 | Asynchronous RAG job processing and progress messaging |

The backend, AI service and RAG worker share the PostgreSQL database.

RabbitMQ connects the backend and RAG worker for background document processing and progress reporting.

The MCP client and local stdio MCP servers run inside the AI-service container. Google Drive MCP runs as a separate container.

## 3. Dockerfiles

Each application service has its own Dockerfile.

| Dockerfile | Build output |
|---|---|
| `platform/frontend/Dockerfile` | Nginx image serving the production React build |
| `platform/backend/Dockerfile` | Production Node.js/Express image |
| `platform/ai-service/Dockerfile` | Python AI service with required MCP components |
| `platform/rag-worker/Dockerfile` | Python document-processing worker |
| `deployment/google-drive-mcp.Dockerfile` | Google Drive MCP HTTP server |

The frontend and backend use multi-stage builds:

- The build stage installs dependencies and produces the application output.
- The runtime stage contains only the files and dependencies needed to run the application.

The AI-service image also includes the local MCP server implementations required by its stdio integrations.

Application images are built separately and published to GitHub Container Registry (GHCR). The production Compose configuration references these prebuilt images rather than defining image build contexts.

## 4. Docker Compose Configuration

The main Compose file is:

`deployment/docker-compose.yml`

Compose also configures:

- Container environment variables.
- Internal service URLs.
- Startup dependencies.
- Health checks for PostgreSQL and RabbitMQ.
- Persistent volumes and host directory mounts.
- Automatic restart policies.

### Internal Networking

Docker Compose creates a network through which services communicate using their service names.

Examples:

| Communication | Internal address |
|---|---|
| Backend → PostgreSQL | `postgres:5432` |
| Backend → AI service | `http://ai-service:8000` |
| Backend → RabbitMQ | `rabbitmq:5672` |
| AI service → Google Drive MCP | `http://google-drive-mcp:3100/mcp` |
| RAG worker → PostgreSQL | `postgres:5432` |
| RAG worker → RabbitMQ | `rabbitmq:5672` |

These internal addresses are used instead of `localhost`, because `localhost` inside a container refers to that same container.

### Startup Dependencies

Compose uses `depends_on` to define startup dependencies.

PostgreSQL and RabbitMQ have health checks, and dependent services wait for these infrastructure services to become healthy.

Some application dependencies use `service_started`, which ensures that the dependent container has started but does not guarantee that its application is ready to accept requests.

## 5. Nginx and Frontend Routing

Nginx serves the production React application and handles application-level routing for backend communication.

Configuration:

`deployment/nginx/default.conf`

The routing rules are:

| Path | Destination |
|---|---|
| `/` | React application |
| `/api/` | Express backend |
| `/ws` | Express WebSocket server |

The frontend uses same-origin API requests, so the production Vite backend URL is configured as an empty string.

Nginx forwards HTTP API requests and handles WebSocket upgrade headers for real-time communication.

Nginx also routes Google Drive MCP authorization, token, registration, revocation, discovery and MCP requests to the Google Drive MCP container. The service is not published directly on host port 3100; it is accessed internally through the reverse-proxy configuration.

The React application's client-side routes fall back to `index.html`.

Caddy listens on ports 80 and 443 and handles public HTTPS termination for questai.co.in and www.questai.co.in. It forwards incoming requests to the frontend Nginx server, which applies the application-specific routing rules.

## 6. Environment Configuration

Deployment environment variables are maintained in:

`deployment/.env`

A template is provided at:

`deployment/.env.example`

Before starting the deployment:

1. Copy `.env.example` to `.env`.
2. Configure database and RabbitMQ credentials.
3. Configure authentication secrets and OAuth credentials.
4. Configure external API keys.
5. Configure Google Drive MCP and OAuth settings.
6. Set the correct public application and callback URLs.

Compose uses this file for variable interpolation. Variables are passed into individual containers through their `environment` configuration.

The actual `.env` file must not be committed to source control.

For local development, localhost URLs may be used where appropriate. Before hosted deployment, configure the actual public application URL, OAuth callback URLs and Google Drive MCP issuer URL. The Google Drive MCP team-mode issuer must be reachable through HTTPS in a hosted environment.

See [Environment Variables](environment-variables.md) for the complete configuration reference.

## 7. Persistent Storage

QuestAI uses Docker volumes and host directory mounts to preserve data beyond container lifetimes.

| Storage | Type | Purpose |
|---|---|---|
| `postgres_data` | Docker volume | PostgreSQL database files |
| `rabbitmq_data` | Docker volume | RabbitMQ broker data |
| `rag_model_cache` | Docker volume | Cached embedding model files |
| `google_drive_mcp_data` | Docker volume | Google Drive MCP team-mode state, including user authorization data and refresh tokens |
| `mcp_file_handoff` | Docker volume | File handoff between AI service and Google Drive MCP |
| `caddy_data` | Docker volume | Caddy certificates and related persistent data |
| `caddy_config` | Docker volume | Caddy configuration state |
| `storage/studyquest/users` | Host directory mount | Uploaded user files |

The backend stores uploaded files under the mounted StudyQuest storage directory.

The backend and RAG worker mount the same host directory at `/app/storage/studyquest/users`. Both services use this path as `STUDYQUEST_STORAGE_ROOT`, allowing the worker to access uploaded files using the relative paths provided by the backend.

Directory permissions must be verified during integrated testing to ensure the RAG worker can read uploaded files.

Persistent volumes should not be removed during routine container recreation. Removing volumes can permanently delete their associated data.

## 8. Database Migrations

Database schema migrations are maintained under:

`platform/database/migrations/`

The backend image includes the migration files and the compiled migration runner.

Migrations are executed explicitly rather than automatically when the backend container starts.

After PostgreSQL is running and the production backend image has been pulled, run:

```bash
docker compose run --rm --no-deps backend npm run migrate:prod
```

This executes the production migration script against the PostgreSQL service.

The migration runner tracks applied migrations in `public.schema_migrations` and skips migrations that have already been applied.

The LangGraph PostgreSQL checkpointer also initializes its own checkpoint tables through the AI service.

See [Database](database.md) for the schema and migration details.

## 9. Building and Starting the Deployment

Run the following commands from `deployment/`.

### Configure environment variables

```bash
cp .env.example .env
```

Edit `.env` and provide the required configuration.

### Validate Compose configuration

```bash
docker compose config
```

This checks the resolved Compose configuration and helps identify missing variables or configuration errors.

### Pull application images

```bash
docker compose pull
```

### Start supporting services

```bash
docker compose up -d postgres rabbitmq
```

Wait until PostgreSQL and RabbitMQ report healthy status.

### Apply database migrations

```bash
docker compose run --rm --no-deps backend npm run migrate:prod
```

### Start the application

```bash
docker compose up -d
```

This starts the remaining services and keeps them running in the background.

**Note:** Verify shared storage directory permissions during integrated testing, particularly the RAG worker's ability to read uploaded files.

## 10. Inspecting and Managing Containers

Useful Docker Compose commands:

**List running containers**

```bash
docker compose ps
```

**View logs**

```bash
docker compose logs -f
```

**View logs for an individual service**

```bash
docker compose logs -f backend
```

**Restart a service**

```bash
docker compose restart backend
```

**Stop the deployment**

```bash
docker compose down
```

Stopping the deployment does not remove named volumes.

Avoid using `docker compose down -v` during routine operations because it removes the named volumes and their persistent data.

## 11. Deployment Verification

After the containers have been created and started, verify the deployment in stages.

### Infrastructure

- PostgreSQL reports healthy status.
- RabbitMQ reports healthy status.
- Database migrations have completed successfully.
- Persistent volumes are present.

### Application Services

- Frontend is accessible through Nginx.
- Backend responds to HTTP requests.
- AI service starts and initializes its dependencies.
- RAG worker connects to PostgreSQL and RabbitMQ.
- Google Drive MCP server is reachable from the AI service.

### End-to-End Functionality

- User registration and authentication.
- Google and GitHub OAuth login.
- Chat requests and streamed AI responses.
- WebSocket communication.
- File upload and RAG processing.
- Retrieval from uploaded documents.
- Note creation and retrieval.
- Study and test workflows.
- Google Drive authorization and operations.

Also verify that uploaded files, database records, model caches and Google Drive MCP state survive container recreation.

### Reverse proxy and HTTPS

- Caddy starts successfully.
- The public domain is accessible over HTTPS.
- HTTP requests are redirected to HTTPS.
- Nginx correctly routes API and WebSocket requests.
- Google Drive MCP OAuth and MCP endpoints are reachable through the public reverse proxy.

## 12. Deployment Scope

The current deployment targets a single-host Docker Compose environment. It provides HTTPS through Caddy, containerized application services, shared infrastructure, persistent storage and asynchronous background processing.

It does not currently include:

- Kubernetes orchestration.
- Multi-host deployment.
- High-availability infrastructure.
- Automated horizontal scaling.
- Automated CI/CD deployment pipelines.

These are outside the scope of the initial deployment and can be considered separately if the application requirements grow.