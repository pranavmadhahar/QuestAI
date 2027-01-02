<div align="center">

<h1>QuestAI</h1>

<p>
  <strong>Every quest leads somewhere...</strong>
</p>

<p>
  An AI-powered learning, research and workspace management platform.
</p>

<p>
  <em>Explore ideas. Build knowledge. Challenge yourself. Turn curiosity into understanding.</em>
</p>

<p align="center">
  <a href="https://questai.co.in">🌐 Live Application: questai.co.in</a>
  <br />
  <a href="https://github.com/pranavmadhahar/QuestAI/actions/workflows/ci.yml">
    <img src="https://github.com/pranavmadhahar/QuestAI/actions/workflows/ci.yml/badge.svg" alt="CI Status" />
  </a>
</p>

</div>

---

## About QuestAI

QuestAI is an AI-powered learning, research and workspace management platform designed to help you explore ideas, build knowledge, challenge yourself and turn curiosity into understanding.

Built around an **immersive, fluid, intuitive and user-centric experience**, QuestAI reimagines how people interact with applications through a natural language-based interface.

**Natural language is the interface. Interaction brings it to life.**

Rather than relying on conventional navigation and disconnected workflows, QuestAI brings workspace management, knowledge organisation, learning, research and application operations into one continuous conversational experience. Its dedicated workspaces provide a structured environment to organise knowledge and manage personal notes, while AI-orchestrated workflows help users explore information, interact with contextual UI components and accomplish tasks through natural conversation.

## Motivation & Learning Journey

QuestAI is the culmination of a learning journey that began with exploring individual technologies and gradually progressed towards building a larger, interconnected application.

Over the months leading up to QuestAI, I focused on learning and experimenting with several technologies through short courses and individual hands-on projects. I documented these experiments and published their code on GitHub as part of my learning journey series.

Although these projects helped me understand individual technologies independently, I wanted to go further. I wanted to understand how these technologies could work together within a real application, with multiple services, responsibilities, dependencies and communication patterns.

I had also built **HireQuest**, an earlier full-stack AI application that served as an inspiration and gave me an initial opportunity to explore the integration of frontend, backend and AI capabilities.

With QuestAI, I deliberately chose a project that stretched beyond my existing skill level. I wasn't starting with the knowledge of how to design and integrate a system of this complexity. Learning how to do that was one of the primary objectives.

Throughout its development, I focused on understanding the higher-level architecture, the responsibilities of individual components, how services communicate, how data flows through the system and the reasoning behind important technical decisions.

This meant moving beyond implementing isolated features and exploring broader engineering concepts such as service boundaries, authentication across services, asynchronous processing, real-time communication, AI orchestration, retrieval pipelines, external tool integrations and deployment.

### AI-Assisted Development & Collaboration

QuestAI was developed through an iterative, AI-assisted collaborative process. I worked with AI throughout the entire development lifecycle, beginning with brainstorming and architectural exploration and continuing through technology selection, implementation, debugging, integration, refinement and deployment.

I approached AI not merely as a code-generation tool, but as a development collaborator and learning assistant. Our interactions involved exploring architectural alternatives, understanding unfamiliar technologies, evaluating implementation approaches, investigating errors, resolving integration challenges and refining the overall system.

The development process was collaborative and iterative. I directed the project, defined requirements, explored technical decisions, evaluated suggestions, and worked through the implementation and integration of individual components. AI contributed ideas, explanations, code, alternatives and problem-solving assistance, while I remained actively involved in understanding the resulting system and its engineering trade-offs.

This approach allowed me to work beyond my existing technical experience, learn unfamiliar concepts in context and progressively develop an understanding of how individual technologies and services fit together within a larger application.

### Prior Technical Learning & Preparation

Before undertaking QuestAI, I explored the following technologies and concepts through focused learning exercises and practical implementations:

| Area                                  | Technologies & Concepts                                            |
| ------------------------------------- | ------------------------------------------------------------------ |
| Programming Languages                 | Typescript
| Caching and Data Management           | Redis                                                              |
| Real-time Communication               | WebSockets                                                         |
| Messaging and Asynchronous Processing | Messaging Queues, BullMQ, RabbitMQ                                 |
| Database Technologies                 | PostgreSQL                                                         |
| Database Extensions and Data Types    | pgvector, JSONB                                                    |
| AI Tool Integration                   | Model Context Protocol (MCP), custom server and client development |
| Authentication and Authorization      | Authentication, Authorization, OAuth 2.0, Passport.js              |

These learning projects provided the groundwork for understanding individual technologies before attempting to integrate them into a larger application.

QuestAI became the next step in that journey: bringing together much of what I had learned and exploring the architectural and engineering challenges involved in integrating these technologies into a cohesive system.

### QuestAI as a Reusable Engineering Foundation

I also see QuestAI as an evolving engineering reference for future projects.

Throughout its development, I explored and integrated technologies and architectural patterns that I had previously studied independently. This gave me the opportunity to understand not only how individual technologies work, but also how they interact within a larger application.

For example, the authentication implementation brings together email/password authentication, Google and GitHub OAuth, email verification, password recovery and guest sessions.

Having studied and integrated these capabilities into one application, I now have a practical implementation to revisit, understand and adapt when building future projects.

I intend to follow the same approach with other areas of the system, including database architecture, background processing, real-time communication, RAG pipelines, MCP integrations and deployment.

The objective isn't to blindly reuse existing code. It's to understand the underlying patterns, their trade-offs and their dependencies so that I can make better architectural decisions and adapt them to different requirements.

**I didn't build QuestAI because I already knew how to build a system like this. I built it because I wanted to learn how.**

QuestAI is both a product and a learning project. It represents an important step in moving from understanding individual technologies in isolation to understanding how they function as parts of a larger software system.

It isn't the end of that learning process, but a foundation I can build upon, revisit and improve as I take on more ambitious engineering challenges.

---

## Key Features

### 1. Immersive Conversational Experience

An immersive, fluid, intuitive and user-centric experience built around a natural language-based interface. Interact with QuestAI through contextual UI components, execute tasks and move seamlessly between activities without disrupting the conversational flow.

**Natural language is the interface. Interaction brings it to life.**

### 2. Workspace Management

QuestAI provides two complementary workspaces to help you organise, maintain and build your personal knowledge.

#### 2.1. Domains Workspace

Build a structured knowledge repository by organising your learning materials into domains and subdomains. Create and manage knowledge areas, upload documents, and organise related resources within their respective domains. Explore, retrieve, update and download your resources through natural language interactions.

#### 2.2. Personal Notes Workspace

Maintain a dedicated Personal Notes space to capture and organise your knowledge. Create your own notes or save AI-generated notes from conversations, research and YouTube transcripts. When you're ready to explore a note further, move it into your knowledge domains to ask questions, study its contents or generate interactive tests.

**Organise your knowledge. Capture your ideas. Connect learning with discovery.**

### 3. Intelligent Document Processing & Retrieval

Process documents stored in your Domains workspace through QuestAI's RAG pipeline. The pipeline chunks, embeds and indexes document contents, transforming them into searchable knowledge.

Explore your materials through semantic and full-text retrieval, ask contextual questions, study the content and generate your choice of interactive tests — multiple-choice (MCQ) or open-ended — with personalised feedback on your responses.

**Organise → Upload → Process → Explore → Learn → Test → Receive Feedback**

### 4. Interactive Learning & Assessment

Explore concepts, learn from your personal knowledge base and challenge yourself through interactive assessments. Engage with questions, submit answers and receive feedback within the conversation.

### 5. YouTube-Based Learning

Discover relevant educational videos through conversational searches. Explore video content, work with transcripts and turn valuable learning material into structured notes that can be saved to your Personal Notes folder or incorporated into your knowledge workspace.

### 6. Google Drive Integration

Connect your Google Drive through individual user authorization and work with files that QuestAI is permitted to access.

QuestAI uses Google's `drive.file` OAuth scope, which limits access to files created by the application or explicitly selected or opened through a supported authorization flow. It does not provide unrestricted access to the user's entire Drive.

The integration supports QuestAI-managed file workflows, subject to the available Drive tools and file-level permissions. Importing arbitrary existing Drive files requires an explicit supported file-selection flow.

### 7. Research & Knowledge Discovery

Explore research papers and academic publications, discover relevant sources, and generate summaries to understand their key ideas and findings. Go beyond simple searches with multi-step, complex research workflows that investigate topics, gather information and synthesise findings.

### 8. Knowledge Graph & Connected Knowledge

Explore relationships and connections between information through Knowledge Graph capabilities. Extend knowledge exploration beyond individual documents by working with connected information and graph-based knowledge operations.

### 9. Task-Oriented AI Assistance

Go beyond question answering. Use natural language to initiate workflows, manage resources, perform operations and accomplish tasks through AI-orchestrated capabilities and contextual interactions.

### 10. Persistent AI Workflows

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

## Testing & Continuous Integration

QuestAI includes automated tests across its backend, AI service, RAG worker, frontend components, and browser-based end-to-end workflows.

### Test Summary

| Component | Testing Framework | Tests |
|---|---|---:|
| Backend | Node.js Test Runner, Supertest | 17 |
| AI Service | pytest | 6 |
| RAG Worker | pytest | 5 |
| Frontend Components | Vitest, React Testing Library | 7 |
| End-to-End | Playwright | 3 |
| **Total** | | **38** |

### Test Coverage

- **Backend:** API endpoints, authentication, and data-related functionality.
- **AI Service:** Content moderation and failure handling.
- **RAG Worker:** Document processing, message acknowledgements, retries, and dead-letter queue handling.
- **Frontend:** Message composer and protected routes.
- **End-to-End:** Unauthenticated access, guest sessions, and session restoration.

### Tracing & Observability

QuestAI uses **LangSmith tracing** during AI workflow development and debugging.

LangSmith traces help inspect LangGraph executions, follow workflow behaviour and investigate issues across graph execution. This has been useful for debugging workflows and refining their execution.

Tracing currently serves as a development and debugging aid; systematic evaluation of AI-generated responses and agent behaviour is planned as a future enhancement.

### Running Tests Locally

Run the test suites independently from their respective service directories.

**Backend**
```bash
cd platform/backend
npm test
```

**AI Service**
```bash
cd platform/ai-service
uv run pytest
```

**RAG Worker**
```bash
cd platform/rag-worker
uv run pytest
```

**Frontend Component Tests**
```bash
cd platform/frontend
npm test
```

**End-to-End Tests**
```bash
cd platform/frontend
npm run test:e2e
```

The backend tests require a configured PostgreSQL test database with the required migrations applied.

### Continuous Integration

GitHub Actions provides automated CI for the project.

The workflow runs on:
- Pushes to the `main` branch.
- Pull requests targeting the `main` branch.

The pipeline contains four independent jobs:

1. **Backend:** Installs dependencies, runs database migrations, executes backend tests, and builds the application.
2. **AI Service:** Installs Python dependencies and executes pytest.
3. **RAG Worker:** Installs Python dependencies and executes pytest.
4. **Frontend:** Runs component tests, linting, production build, and Playwright end-to-end tests.

This helps verify changes across the application's services before they are integrated into the main branch.

[View GitHub Actions Workflows](https://github.com/pranavmadhahar/QuestAI/actions)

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

QuestAI is an actively evolving project, currently deployed and accessible at [questai.co.in](https://questai.co.in).

The application brings together its core services, conversational workflows, knowledge management, document processing, AI integrations and containerised architecture.

Core application functionality and supporting infrastructure have been implemented, with automated testing and continuous integration in place. Development continues through refinement, validation, performance improvements and planned enhancements to AI workflow reliability.

The project remains a work in progress, with further engineering improvements planned as the system evolves.

---

### Future Improvements

- **Agent Evaluations:** Build on existing testing and LangSmith tracing by introducing systematic evaluations of AI agents. Assess response quality, task completion, tool usage, reasoning consistency and reliability across different workflows.
- Expand automated test coverage and observability across services.
- Further optimise RAG performance, retrieval quality and resource utilisation.

---

## Vision

QuestAI aims to make interacting with AI applications feel less like operating software and more like having a continuous, intelligent workspace.

**Every quest leads somewhere.**
