 <h1 align="center">QuestAI</h1>
<p align="center">
  <strong>Every quest leads somewhere...</strong>
</p>
<p align="center">An AI-powered learning and research platform.</p>
<p align="center">
  <em>Explore ideas. Build knowledge. Challenge yourself. Turn curiosity into understanding.</em>
</p>

---



## About QuestAI

QuestAI is an AI-powered learning and research platform designed to help you explore ideas, build knowledge, challenge yourself and turn curiosity into understanding.

Built around an **immersive, fluid, intuitive and user-centric experience**, QuestAI reimagines how people interact with applications through a natural language-based interface.

**Natural language is the interface. Interaction brings it to life.**

Rather than relying on conventional navigation and disconnected workflows, QuestAI brings application operations, knowledge management, learning and research into one continuous conversational experience. Users can express their intentions naturally, interact with contextual UI components and accomplish tasks through AI-orchestrated workflows.

## Key Features

### 1. Immersive Conversational Experience

An immersive, fluid, intuitive and user-centric experience built around a natural language-based interface. Interact with QuestAI through contextual UI components, execute tasks and move seamlessly between activities without disrupting the conversational flow.

**Natural language is the interface. Interaction brings it to life.**

### 2. Personal Knowledge Management

Build and organise your personal knowledge workspace with domains, subdomains and uploaded documents. Create, manage, retrieve, update and download your learning resources through natural language interactions.

### 3. Personal Notes Workspace

Maintain a dedicated Personal Notes folder to capture and organise your knowledge. Save AI-generated notes from conversations, research and YouTube transcripts, or create your own notes. Move notes into your knowledge domains whenever you're ready to explore them further, ask questions, study their contents or generate interactive tests.

### 4. Intelligent Document Processing & Retrieval

Organise your learning materials within your Domains folder, structured into domains and subdomains. Upload documents and let QuestAI's RAG pipeline process, chunk, embed and index their contents, transforming them into searchable knowledge.

Explore your materials through semantic and full-text retrieval, ask contextual questions, study the content and generate your choice of interactive tests — multiple-choice (MCQ) or open-ended — with personalised feedback on your responses.

**Organise → Upload → Process → Explore → Learn → Test → Receive Feedback**

### 5. Interactive Learning & Assessment

Explore concepts, learn from your personal knowledge base and challenge yourself through interactive assessments. Engage with questions, submit answers and receive feedback within the conversation.

### 6. YouTube-Based Learning

Discover relevant educational videos through conversational searches. Explore video content, work with transcripts and turn valuable learning material into structured notes that can be saved to your Personal Notes folder or incorporated into your knowledge workspace.

### 7. Google Drive Integration

Connect your Google Drive and manage documents through natural language interactions. Browse and search files, download documents into your workspace, and upload or move documents between your personal knowledge base and Google Drive.

### 8. Research & Knowledge Discovery

Explore research papers and academic publications, discover relevant sources, and generate summaries to understand their key ideas and findings. Go beyond simple searches with multi-step, complex research workflows that investigate topics, gather information and synthesise findings.

### 9. Knowledge Graph & Connected Knowledge

Explore relationships and connections between information through Knowledge Graph capabilities. Extend knowledge exploration beyond individual documents by working with connected information and graph-based knowledge operations.

### 10. Task-Oriented AI Assistance

Go beyond question answering. Use natural language to initiate workflows, manage resources, perform operations and accomplish tasks through AI-orchestrated capabilities and contextual interactions.

### 11. Persistent AI Workflows

QuestAI maintains AI workflow state and checkpoints in PostgreSQL, supporting stateful, multi-step interactions. Supported workflows can resume from saved execution states, helping preserve continuity across interactions.

---

## Security & Responsible AI

QuestAI incorporates application-level security controls and AI safety measures to help protect user interactions, application resources and generated content.

### Application Security

- **Input Validation & Sanitisation:** Validate incoming data and sanitise inputs where appropriate.
- **Secure Cookie Configuration:** Apply secure cookie settings for authentication and session management.
- **CORS Configuration:** Restrict cross-origin requests to configured origins.
- **CSRF Protection:** Protect relevant application endpoints against Cross-Site Request Forgery.
- **Request & Upload Limits:** Enforce request body and file upload size limits.
- **API Rate Limiting:** Limit request frequency to help prevent abuse.
- **SQL Injection Prevention:** Use parameterised queries for database operations.
- **Safe Error Handling:** Handle invalid inputs, unexpected failures and external service errors safely.

### AI Safety & Content Moderation

- **Input Moderation:** Screen incoming user messages using the OpenAI Moderation API.
- **Output Moderation:** Check AI-generated responses before presenting the final response to users.
- **Test Question Moderation:** Validate and moderate AI-generated assessment questions before presenting them to users.
- **Moderation Failure Handling:** Handle moderation API failures safely rather than silently allowing unchecked content through.

### Product Scope & Behavioural Boundaries

QuestAI's first product, StudyQuest, is designed around four core areas:

- Study and learning.
- Education and knowledge exploration.
- Research and academic discovery.

The Main Agent instructions establish these product boundaries and guide the agent's behaviour, tool usage and responses within the StudyQuest context.

---

## Technology Stack

QuestAI brings together modern frontend, backend, AI and infrastructure technologies.

| Layer                   | Technologies                                                |
| ----------------------- | ----------------------------------------------------------- |
| Frontend                | React, TypeScript, Vite, Tailwind CSS                       |
| Backend                 | Node.js, Express                                            |
| AI Service              | Python, FastAPI, LangChain, LangGraph, Deep Agents          |
| AI & Embeddings         | OpenAI models, Sentence Transformers                        |
| Database                | PostgreSQL, pgvector                                        |
| Asynchronous Processing | RabbitMQ, Pika                                              |
| Real-time Communication | WebSockets, Server-Sent Events (SSE)                        |
| Integrations            | Model Context Protocol (MCP), Google Drive, GitHub, YouTube |
| Containerisation        | Docker, Docker Compose                                      |
| Web Server              | Nginx                                                       |

---

## Architecture Overview

QuestAI follows a **containerised, service-oriented architecture**, with independently running application services and shared infrastructure.

The platform separates user interaction, application operations, AI orchestration and asynchronous document processing into distinct services.

### High-Level Architecture

```mermaid
flowchart TB
    subgraph APP["QuestAI Application"]
        FE["Frontend<br/>React + Nginx"]
        BE["Backend<br/>Node.js + Express"]

        subgraph AI_SERVICE["AI Service Container"]
            AI["AI Service<br/>FastAPI + LangGraph"]
            MCP_CLIENT["MCP Client"]
            KG["Knowledge Graph MCP<br/>stdio server"]
            AI --- MCP_CLIENT
            MCP_CLIENT <-->|MCP over stdio| KG
        end

        RAG["RAG Worker<br/>Python"]
        GDRIVE["Google Drive MCP<br/>HTTP Server"]
    end

    subgraph INFRA["Shared Infrastructure"]
        DB[("PostgreSQL<br/>+ pgvector")]
        MQ[("RabbitMQ")]
        FS[("Persistent File Storage")]
    end

    FE <-->|HTTP / WebSocket| BE
    BE <-->|HTTP request / SSE response| AI

    AI <-->|MCP over HTTP| GDRIVE

    BE -->|Publish jobs| MQ
    MQ -->|Consume jobs| RAG
    RAG -->|Publish progress| MQ
    MQ -->|Progress events| BE

    BE <--> DB
    AI <--> DB
    RAG <--> DB

    BE <--> FS
    RAG <--> FS
```

### Core Service Responsibilities

- **Frontend:** Provides the conversational interface and contextual interactive components.
- **Backend:** Handles authentication, application APIs, WebSocket communication, file operations and asynchronous job coordination.
- **AI Service:** Orchestrates conversational workflows, AI agents, learning and testing capabilities, retrieval and MCP integrations.
- **Knowledge Graph MCP:** Provides graph-based knowledge operations through an MCP server integrated with the AI service.
- **RAG Worker:** Processes uploaded documents asynchronously, generates embeddings and stores searchable document chunks.
- **Google Drive MCP:** Provides external Google Drive operations through an HTTP-based MCP server.
- **PostgreSQL:** Stores application data, user information, conversations, knowledge resources, embeddings and AI workflow checkpoints.
- **RabbitMQ:** Coordinates asynchronous document-processing jobs and progress updates.
- **Persistent Storage:** Stores uploaded documents and other user files independently of application containers.

For a detailed explanation, see [Architecture Documentation](docs/architecture.md).

---

## Getting Started

QuestAI is designed to run locally using the development environment or through its Docker Compose deployment setup.

### Prerequisites

- Node.js
- Python 3.13+
- uv
- PostgreSQL with pgvector
- RabbitMQ
- Docker and Docker Compose (for containerised deployment)

You'll also need the appropriate API credentials and environment configuration for the AI models and integrations you intend to use.

### Development Setup

1. Clone the repository:

   ```bash
   git clone https://github.com/pranavmadhahar/QuestAI.git
   cd QuestAI
   ```

2. Configure the environment variables using the provided `.env.example` files.

3. Follow the development setup guide to install dependencies, configure PostgreSQL and RabbitMQ, apply database migrations and start the application services.

**Detailed instructions:** [Development Setup](docs/development-setup.md)

### Docker Deployment

QuestAI includes Dockerfiles, Docker Compose configuration and Nginx routing for containerised deployment.

Refer to the [Deployment Guide](docs/deployment.md) for configuration, database migrations, persistent storage and deployment instructions.

---

## Documentation

Detailed technical documentation is maintained separately to keep the root README focused on the product and its architecture.

| Document                                               | Description                                                       |
| ------------------------------------------------------ | ----------------------------------------------------------------- |
| [Architecture](docs/architecture.md)                   | System architecture, service boundaries and communication         |
| [Development Setup](docs/development-setup.md)         | Local development environment and setup instructions              |
| [Database](docs/database.md)                           | Database schemas, tables, migrations and vector storage           |
| [Backend](docs/backend.md)                             | Express APIs, authentication, WebSockets and backend integrations |
| [AI Service](docs/ai-service.md)                       | AI agents, LangGraph workflows, learning and testing              |
| [RAG Pipeline](docs/rag-pipeline.md)                   | Document ingestion, processing, embeddings and retrieval          |
| [MCP Integrations](docs/mcp-integrations.md)           | MCP architecture, tools and external integrations                 |
| [Environment Variables](docs/environment-variables.md) | Environment configuration and security considerations             |
| [Deployment](docs/deployment.md)                       | Dockerfiles, Compose configuration and deployment workflow        |

---

## Project Status

QuestAI is an actively developed project.

The core application services, conversational workflows, knowledge management, document processing, AI integrations and containerised deployment configuration are being developed as part of the project.

The current focus is on completing integration testing, validating the containerised environment and preparing the platform for deployment.

---

## Vision

QuestAI aims to make interacting with AI applications feel less like operating software and more like having a continuous, intelligent workspace.

**Every quest leads somewhere.**
