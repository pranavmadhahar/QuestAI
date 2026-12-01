# QuestAI — Development Setup

This guide explains how to configure and run QuestAI in a local development environment.

## 1. Prerequisites

Install the following tools before setting up the project:

| Tool | Purpose |
|---|---|
| Git | Source code management |
| Node.js 22 | Frontend and backend development |
| npm | JavaScript dependency management |
| Python 3.13+ | AI service and RAG worker |
| uv | Python dependency and environment management |
| PostgreSQL | Application database with pgvector |
| RabbitMQ | Asynchronous job processing |

A code editor such as Visual Studio Code is recommended.

## 2. Clone the Repository

Clone the QuestAI repository and navigate to the project directory:

```bash
git clone <repository-url>
cd QuestAI
```

The repository is organized into the following main directories:

```text
QuestAI/
├── deployment/
├── docs/
├── platform/
│   ├── ai-service/
│   ├── backend/
│   ├── database/
│   ├── frontend/
│   ├── mcp/
│   └── rag-worker/
├── storage/
├── LICENSE
└── README.md
```

## 3. Environment Configuration

QuestAI uses environment variables to configure application services and external integrations.

Configure the required environment variables for each service using its corresponding environment configuration.

These may include:

- Database connection details.
- RabbitMQ connection details.
- Authentication and JWT secrets.
- OAuth credentials for Google and GitHub.
- AI provider API keys.
- External MCP integration credentials.
- File storage paths.
- Internal service URLs.

Refer to [Environment Variables](environment-variables.md) for the configuration details.

Each service provides a corresponding .env.example file listing its configuration variables. Copy the relevant example to .env and configure the required values before starting the service.

**Important:** Never commit actual credentials, API keys, OAuth secrets or production configuration files to the repository.

## 4. Database Setup

QuestAI uses PostgreSQL as its primary database.

1. Install and start PostgreSQL.
2. Install or enable the required pgvector extension.
3. Create the QuestAI database.
4. Configure the database connection variables.
5. Run the backend database migrations.

The backend provides the migration command:

```bash
cd platform/backend
npm run migrate
```

The migrations create the required database schemas and tables.

Refer to [Database Architecture](database.md) for schema details and migration information.

## 5. Backend Setup

The backend is built using Node.js, Express and TypeScript.

Navigate to the backend directory:

```bash
cd platform/backend
```

Install dependencies:

```bash
npm ci
```

Configure the required environment variables and ensure PostgreSQL and RabbitMQ are accessible.

Start the backend development server:

```bash
npm run dev
```

## 6. Frontend Setup

The frontend uses React, TypeScript, Vite and Tailwind CSS.

Navigate to the frontend directory:

```bash
cd platform/frontend
```

Install dependencies:

```bash
npm ci
```

Configure the frontend environment variables and ensure the backend URL is accessible.

VITE_BACKEND_URL is used for local development.

Start the frontend development server:

```bash
npm run dev
```

## 7. AI Service Setup

The AI service uses Python, FastAPI, LangGraph and DeepAgents.

Navigate to the AI service directory:

```bash
cd platform/ai-service
```

Install dependencies and create the Python virtual environment using uv:

```bash
uv sync
```

The MCP client is included as a dependency of the AI service and is installed as part of this process.

Configure the required environment variables, including database connection details and AI provider credentials.

LangSmith should be included among the optional integrations/configuration variables.

Start the AI service:

```bash
uv run uvicorn src.main:app --reload
```

The AI service initializes the configured MCP integrations during application startup.

## 8. RAG Worker Setup

The RAG worker is a separate Python application responsible for asynchronous document processing.

Navigate to its directory:

```bash
cd platform/rag-worker
```

Install dependencies and create the Python virtual environment:

```bash
uv sync
```

Configure the required environment variables, including:

- PostgreSQL connection details.
- RabbitMQ connection details.
- Document storage path.
- Embedding model configuration.

Start the worker:

```bash
uv run python worker.py
```

The worker requires access to RabbitMQ, PostgreSQL and the uploaded-file storage used by the backend.

## 9. Running QuestAI Locally

Before starting the application components, ensure the required infrastructure services are running.

### Start PostgreSQL

PostgreSQL is installed directly on the Linux development machine and runs as a system service.

```bash
sudo systemctl start postgresql
sudo systemctl status postgresql
```

### Start RabbitMQ

RabbitMQ runs in a Docker container and is started manually:

```bash
docker start rabbitmq
docker ps
```
This command assumes that a RabbitMQ container named rabbitmq has already been created. If the container does not exist, create it before starting the service.

### Start Application Components

Run each application component in its own terminal:

| Component | Development command |
|---|---|
| Backend | `npm run dev` |
| Frontend | `npm run dev` |
| AI service | `uv run uvicorn src.main:app --reload` |
| RAG worker | `uv run python worker.py` |

The Google Drive MCP server must also be available when its integration is required.

Once the services are running, open the frontend using the local Vite development URL.

## 10. Additional Documentation

For more information about the individual components and their implementation, refer to:

- [System Architecture](architecture.md)
- [Database Architecture](database.md)
- [Backend](backend.md)
- [AI Service](ai-service.md)
- [RAG Pipeline](rag-pipeline.md)
- [MCP Integrations](mcp-integrations.md)
- [Environment Variables](environment-variables.md)
- [Deployment](deployment.md)