# QuestAI — System Architecture

## 1. Overview

QuestAI follows a containerised, service-oriented architecture, with independently running application services and shared infrastructure.

The application separates its main responsibilities into independently running services, each handling a specific part of the system:

- **Frontend:** User interface and client-side interactions.
- **Backend:** Authentication, application APIs, WebSocket communication and file management.
- **AI service:** AI agent orchestration, study and test workflows, and MCP client integration.
- **RAG worker:** Asynchronous document processing and embedding generation.
- **Google Drive MCP:** Independently deployed MCP server for Google Drive integration.

PostgreSQL provides persistent data storage, while RabbitMQ handles asynchronous communication and background processing.

Some logical components share a deployment unit. For example, the MCP client and its stdio-based MCP server processes run inside the AI-service container.

## 2. High-Level Architecture

```mermaid
flowchart TB
    User[User / Browser]

    subgraph Application["QuestAI Application"]
        Frontend["Frontend<br/>React + Nginx"]
        Backend["Backend<br/>Node.js + Express"]
        AI["AI Service<br/>FastAPI + LangGraph"]
        RAG["RAG Worker"]
        Drive["Google Drive MCP<br/>HTTP Server"]

        subgraph MCP["Inside AI-Service Container"]
            MCPClient["MCP Client<br/>Python Dependency"]
            Stdio["Stdio MCP Servers<br/>Subprocesses"]
        end
    end

    subgraph Infrastructure["Infrastructure"]
        DB[("PostgreSQL")]
        MQ[("RabbitMQ")]
        Storage[("Persistent File Storage")]
    end

    User -->|HTTP: Load application| Frontend
    Frontend <-->|HTTP: APIs| Backend
    Frontend <-->|WebSocket: Chat and real-time updates| Backend
    Backend <-->|HTTP request / SSE response| AI

    MCPClient <-->|stdio| Stdio
    MCPClient <-->|HTTP| Drive

    Backend <--> DB
    AI <--> DB
    RAG <--> DB

    Backend -->|RAG Jobs| MQ
    MQ -->|Jobs| RAG
    RAG -->|Progress Events| MQ
    MQ -->|Progress Events| Backend

    Backend <--> Storage
    RAG <--> Storage
```

The diagram represents QuestAI's current service architecture. In the hosted deployment, Caddy provides the public HTTPS entry point and forwards requests to the frontend Nginx server, which routes application requests to the appropriate backend services.

## 3. Application Components

### Frontend

**Technology:** React, TypeScript, Vite, Tailwind CSS and Nginx.

- Provides the QuestAI user interface.
- Handles chat interactions and displays AI responses.
- Communicates with backend APIs through HTTP.
- Uses WebSockets for real-time chat and processing updates.

### Backend

**Technology:** Node.js, Express, TypeScript and WebSocket.

- Handles authentication and authorization.
- Provides APIs for users, domains, files and notes.
- Manages uploaded-file storage.
- Handles chat WebSocket connections.
- Communicates with the AI service for chat and test operations.
- Publishes RAG jobs and consumes processing progress events through RabbitMQ.

### AI Service

**Technology:** Python, FastAPI, LangGraph and DeepAgents.

- Orchestrates the main AI agent.
- Provides study and test workflows.
- Integrates research and knowledge tools.
- Maintains LangGraph execution state using PostgreSQL-backed checkpoints.
- Streams AI responses through Server-Sent Events (SSE).

The AI service includes the MCP client as a Python dependency. The client initializes configured MCP connections and exposes tools to the AI application.

MCP integrations have different deployment arrangements:

- **Stdio MCP servers:** Run as subprocesses inside the AI-service container.
- **Remote HTTP MCP servers:** Accessed over the network.
- **Google Drive MCP:** Runs independently in its own container and communicates with the AI service through HTTP.

### RAG Worker

**Technology:** Python, RabbitMQ, Docling, LangChain and PostgreSQL/pgvector.

- Consumes document-processing jobs from RabbitMQ.
- Extracts and cleans document content.
- Splits content into chunks and generates embeddings.
- Stores chunks and embeddings in PostgreSQL.
- Publishes processing progress events.
- Handles retries and failed jobs through RabbitMQ queues.

The RAG worker runs independently, allowing document processing to happen asynchronously without blocking application requests.

It requires access to the same uploaded-file storage used by the backend.

### Google Drive MCP

**Technology:** Node.js and Google Drive MCP server.

- Provides Google Drive operations through MCP.
- Runs as an independent HTTP service in its own container.
- Supports the application's connected Google Drive functionality.
- Uses its configured persistent storage for MCP state.

## 4. Infrastructure Components

### PostgreSQL

PostgreSQL is the primary relational database and persistent storage layer for application data.

It stores:

- User and identity records.
- Domains, subdomains, files and notes metadata.
- Conversations and messages.
- MCP OAuth credentials.
- LangGraph checkpoint data.

The pgvector extension supports vector similarity search for retrieved document chunks and embeddings.

PostgreSQL runs in its own container, with database files persisted through a Docker volume.

### RabbitMQ

RabbitMQ provides asynchronous communication between the backend and RAG worker.

It handles:

- Document-processing jobs.
- RAG progress events.
- Retry and dead-letter processing.

RabbitMQ runs in its own container with persistent data storage.

### File Storage

Uploaded documents are stored on the filesystem rather than inside PostgreSQL.

The backend manages user-specific storage directories containing domains, subdomains and uploaded files.

The backend and RAG worker share access to this storage so the worker can process uploaded documents using the paths supplied in RabbitMQ jobs.

## 5. Service Communication

| Source | Destination | Communication | Purpose |
|---|---|---|---|
| Browser | Frontend / Nginx | HTTP | Load application |
| Frontend | Backend | HTTP | Application APIs |
| Frontend | Backend | WebSocket | Chat and real-time updates |
| Backend | AI service | HTTP request / SSE response | Submit AI requests and receive streamed responses |
| Backend | PostgreSQL | PostgreSQL connection | Application data |
| AI service | PostgreSQL | PostgreSQL connection | Agent checkpoints |
| RAG worker | PostgreSQL | PostgreSQL connection | Store embeddings and chunks |
| Backend | RabbitMQ | AMQP | Publish RAG jobs |
| RAG worker | RabbitMQ | AMQP | Consume jobs and publish progress |
| RabbitMQ | Backend | AMQP | Deliver RAG progress events |
| MCP client | Stdio MCP servers | stdio | Local tool communication |
| MCP client | Google Drive MCP | HTTP | Google Drive operations |

## 6. Key Workflows

### Chat and AI Response

1. The user submits a message through the frontend.
2. The frontend sends it to the backend through WebSocket.
3. The backend forwards the request to the AI service over HTTP.
4. The AI service invokes the main agent and its appropriate tools or workflows.
5. The AI service streams response events through SSE.
6. The backend forwards response updates through WebSocket.
7. The frontend displays the completed response.

Authenticated conversations and messages are persisted by the backend.

### Document Ingestion and RAG

1. The user uploads a document through the frontend.
2. The backend validates the document, saves it to the shared file storage directory and stores its metadata in PostgreSQL.
3. The backend publishes a processing job to RabbitMQ.
4. The RAG worker consumes the job and reads the uploaded file.
5. It extracts content, cleans it, creates chunks and generates embeddings.
6. The worker stores the resulting chunks and embeddings in PostgreSQL.
7. It publishes progress events through RabbitMQ.
8. The backend forwards processing updates to the frontend through WebSockets.

## 7. Deployment Architecture

QuestAI uses Docker Compose to define and manage its application and infrastructure containers.

The planned deployment consists of:

| Container | Responsibility |
|---|---|
| Caddy    | Public HTTPS entry point and reverse proxy |
| Frontend | React application served through Nginx |
| Backend | Express application and WebSocket server |
| AI service | FastAPI, agent orchestration and MCP client |
| RAG worker | Asynchronous document processing |
| Google Drive MCP | Independent HTTP MCP server |
| PostgreSQL | Relational database and vector storage |
| RabbitMQ | Message broker |

Each application service has its own Docker build configuration. PostgreSQL and RabbitMQ use their respective container images.

Docker volumes and host-directory mounts provide persistent storage for database data, RabbitMQ data, Google Drive MCP state, model cache and uploaded documents.

The backend and RAG worker mount the same uploaded-file directory, allowing the worker to access documents using the relative storage paths provided by the backend.

Docker Compose defines the service configuration, networking, environment variables, dependencies and storage mounts required to run the components together.

**Deployment status:** QuestAI is deployed and accessible at [questai.co.in](https://questai.co.in). The deployment uses Docker Compose, with application images hosted on GitHub Container Registry (GHCR). Caddy handles HTTPS termination and reverse proxying, while Docker volumes and host-directory mounts provide persistent storage.
