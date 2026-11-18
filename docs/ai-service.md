# AI Service

## 1. Overview

The AI service is responsible for processing user requests, coordinating AI agents and workflows, retrieving relevant study material, and generating responses.

It is implemented using **FastAPI, LangGraph, LangChain, and Deep Agents**.

The Express backend communicates with the AI service over HTTP. For streaming chat responses, the AI service returns Server-Sent Events (SSE), which the backend forwards to the frontend through its existing WebSocket connection.

## 2. Project Structure

The AI service is organized into the following main directories:

| Directory | Responsibility |
|---|---|
| `src/` | FastAPI application, API routes, configuration, and response schemas. |
| `core/` | Database connections, checkpointer, embeddings, retrieval, and Google Drive OAuth handling. |
| `workflows/` | Main agent, LangGraph workflows, nodes, tools, and runtime context. |
| `tool_registry/` | Loads MCP tools and groups them by MCP server. |

The service also includes notebooks used during development and experimentation.

## 3. Application Initialization

The FastAPI application is initialized in `src/main.py`.

During application startup, its lifespan handler:

1. Opens the PostgreSQL connection pool.
2. Initializes the MCP client and loads the configured MCP tools.
3. Creates the main agent and test graph.
4. Initializes the PostgreSQL-backed LangGraph checkpointer.
5. Stores the initialized agent and test graph in the FastAPI application state.

The database connection pool is closed when the application shuts down.

The service uses PostgreSQL for application queries and persistent LangGraph workflow checkpoints.

## 4. Main Agent

The main agent is created using `create_deep_agent` from the Deep Agents library.

It handles user requests, determines the appropriate capabilities to use, and produces structured responses.

The main agent uses the following tools:

- **Filesystem tools:** Manage domains, subdomains, files, and notes through context-aware wrappers around filesystem MCP tools.
- **Study tool:** Invokes the study workflow to answer questions using uploaded study material.
- **Test tool:** Requests the test workflow.
- **YouTube tool:** Searches YouTube through a dedicated MCP-backed workflow.
- **GitHub tool:** Searches GitHub through a dedicated MCP-backed workflow.
- **Google Drive tool:** Dynamically retrieves and executes tools authenticated for the user's connected Google Drive account.

The authenticated user's ID is passed through the agent's runtime context. Filesystem wrappers use this identity when invoking the underlying MCP tools rather than relying on the agent to supply it.

The main agent returns structured responses using two formats:

- `standard`: Conversational answers.
- `content`: Reusable content such as notes, guides, and reports.

Test questions and results are handled separately by the test workflow.

## 5. Study Workflow

The study workflow is implemented as a LangGraph state graph.

Its main responsibilities are:

1. Resolve the user's request against their uploaded file inventory.
2. Identify relevant files belonging to the authenticated user.
3. Retrieve relevant chunks from PostgreSQL when suitable files are selected.
4. Generate an answer using the retrieved context.

If no suitable uploaded material is available, the workflow can answer using general knowledge without claiming that the answer came from the user's documents.

The retrieval process uses both vector similarity and PostgreSQL full-text search to identify relevant chunks.

Detailed ingestion, embedding, and retrieval implementation is covered in `rag-pipeline.md`.

## 6. Test Workflow

The test workflow is implemented as a separate LangGraph state graph.

It handles test configuration, question generation, answer collection, evaluation, and performance summaries.

### Test execution

1. The main agent invokes `test_tool` when the user requests a test.
2. The tool generates a unique `session_id` and returns the test request to FastAPI.
3. FastAPI invokes the test graph using that session ID as its LangGraph thread ID.
4. The workflow resolves relevant uploaded material and retrieves context.
5. The test configuration is determined from the user's request.
6. Questions are generated one at a time.
7. The workflow pauses using LangGraph's interrupt mechanism to wait for each answer.
8. Once all questions are answered, the workflow evaluates the responses and generates a performance summary.

### Context recovery

If uploaded material does not provide sufficient context, the workflow attempts to obtain relevant external research using Tavily and arXiv tools.

The retrieved research is converted into study context before question generation.

If sufficient context cannot be obtained, the workflow reports that it cannot create the requested test.

When test configuration is incomplete, the workflow uses multiple-choice format and five questions as defaults.

### Test session persistence

The test graph uses PostgreSQL-backed LangGraph checkpoints to preserve its state between questions.

The `session_id` identifies an individual test session and is separate from the chat `conversation_id`.

When an answer is submitted, the AI service:

1. Retrieves the existing test checkpoint.
2. Verifies that the test belongs to the authenticated user.
3. Checks that the workflow is waiting for an answer.
4. Resumes execution using `Command(resume=answer)`.
5. Returns the next question or the completed test results.

## 7. MCP Integrations

The AI service initializes the MCP client during application startup and loads the configured MCP tools.

The tool registry groups these tools by their MCP server names.

Selected MCP tools are used by dedicated workflows and tool wrappers:

- YouTube and GitHub tools are used through their respective LangGraph workflows.
- Filesystem MCP tools are exposed through context-aware wrappers.
- Tavily and arXiv tools are used for external research and test context recovery.
- Google Drive tools are retrieved dynamically using the authenticated user's OAuth credentials.

Google Drive authorization is handled separately for each registered user. OAuth credentials are encrypted and stored in PostgreSQL.

The detailed MCP client, server, and authorization architecture is covered in `mcp-integrations.md`.

## 8. Google Drive OAuth

The AI service manages the Google Drive OAuth flow through its OAuth routes and MCP client provider.

The integration supports:

- Starting Google Drive authorization for a user.
- Completing authorization using the OAuth callback.
- Retrieving the user's stored OAuth credentials.
- Creating Google Drive MCP tools using that user's authorization.
- Disconnecting Google Drive and deleting the stored credentials.

OAuth client information and tokens are encrypted using Fernet before being stored in the `common.mcp_oauth_credentials` table.

The encryption key is supplied through `MCP_OAUTH_ENCRYPTION_KEY`.

The Express backend communicates with these internal OAuth endpoints using the configured internal service token and user ID headers.

## 9. API Endpoints

The AI service exposes the following main endpoints:

| Method | Endpoint | Purpose |
|---|---|---|
| `GET` | `/` | Returns the AI service status message. |
| `GET` | `/health` | Basic health check. |
| `GET` | `/ready` | Checks PostgreSQL connectivity and main-agent initialization. |
| `POST` | `/ai-service/chat/{conversation_id}` | Processes a chat request and returns a completed response. |
| `POST` | `/ai-service/chat/{conversation_id}/stream` | Processes a chat request and streams events using SSE. |
| `POST` | `/ai-service/test/{session_id}/answer` | Submits an answer and resumes a test session. |
| `POST` | `/ai-service/oauth/google-drive/start` | Starts Google Drive authorization. |
| `POST` | `/ai-service/oauth/google-drive/callback` | Completes Google Drive authorization. |
| `DELETE` | `/ai-service/oauth/google-drive` | Disconnects Google Drive. |

The chat endpoints accept a query and optional user ID. The test-answer and internal OAuth endpoints use internal service authentication.

## 10. Streaming Communication

The streaming chat endpoint returns a Server-Sent Events response.

It emits the following events:

| Event | Purpose |
|---|---|
| `start` | Indicates that processing has started. |
| `delta` | Delivers incremental generated text. |
| `complete` | Delivers the final structured AI response. |
| `error` | Reports a failure during streaming. |

The Express backend consumes these events and forwards the generated content to the frontend through WebSocket messages.

The AI service does not establish a separate WebSocket connection with the Express backend.

## 11. Response Schemas and Error Handling

Pydantic models define the request and response structures in `src/models/schemas.py`.

The main response types are:

- `standard`: Conversational response.
- `content`: Structured content artifact.
- `test`: Test question or test result.

Response statuses include:

- `completed`
- `awaiting_answer`
- `incomplete_configuration`
- `insufficient_context`
- `evaluating`
- `error`

The application also defines exception handlers for unexpected errors and OpenAI rate-limit or quota errors.

Rate-limit or quota errors are returned as HTTP 503 responses, while unexpected errors are logged and returned as HTTP 500 responses.

## 12. Running the AI Service

The AI service uses Python 3.13 and `uv` for dependency management.

From the repository root:

```bash
cd platform/ai-service
uv sync
uv run uvicorn src.main:app --reload
```

The service runs on port `8000` by default.

Required environment variables and configuration are documented in `environment-variables.md`.