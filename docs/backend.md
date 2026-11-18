# Backend

The QuestAI backend is built with Node.js, Express, and TypeScript. It acts as the central application server, handling client requests, authentication, database operations, file management, real-time communication, and coordination with the AI service and background workers.

The backend also acts as the integration point between the frontend and other application services.

## 1. Responsibilities

The backend is responsible for:

- User registration, login, logout, and authentication.
- Google and GitHub OAuth authentication.
- Guest session management.
- User, domain, subdomain, file, and note management.
- Conversation history and message persistence.
- WebSocket communication with the frontend.
- Forwarding chat and test requests to the AI service.
- Publishing RAG processing jobs to RabbitMQ.
- Receiving RAG progress events from RabbitMQ.
- Managing Google Drive OAuth communication between the frontend and AI service.
- Managing uploaded-file storage on the local filesystem or mounted persistent storage.

## 2. Project Structure

The backend source code is organised into the following directories:

```text
platform/backend/src/
├── auth/
│   ├── config/
│   ├── controllers/
│   ├── middleware/
│   └── routes/
├── config/
│   ├── database.ts
│   └── env.ts
├── db/
│   └── migrate.ts
├── messaging/
│   ├── rabbitmq.ts
│   ├── rag-publisher.ts
│   └── rag-progress-consumer.ts
├── studyquest/
│   └── api/
│       ├── domains/
│       ├── files/
│       ├── notes/
│       └── services/
├── types/
├── fileStorage.ts
├── server.ts
└── websocket.ts
```

### Main Modules

| Module | Responsibility |
|---|---|
| `auth/` | Authentication controllers, OAuth strategies, routes, and middleware. |
| `config/` | Environment configuration and PostgreSQL connection pool. |
| `db/` | Database migration runner. |
| `messaging/` | RabbitMQ connection, RAG job publishing, and progress consumption. |
| `studyquest/api/` | Domain, file, note, conversation, and AI-service API functionality. |
| `types/` | Custom TypeScript type declarations. |
| `fileStorage.ts` | Uploaded-file storage and filesystem operations. |
| `server.ts` | Express application setup, HTTP server, WebSocket handling, and service lifecycle. |
| `websocket.ts` | WebSocket connection management and user-specific message delivery. |

## 3. Application Initialization

The backend entry point is:

```text
platform/backend/src/server.ts
```

It performs the following operations:

1. Creates the Express application and HTTP server.
2. Configures JSON parsing, cookie parsing, and CORS.
3. Configures WebSocket upgrade handling.
4. Registers authentication and application API routes.
5. Connects to PostgreSQL.
6. Starts the RabbitMQ RAG progress consumer.
7. Starts the HTTP server and WebSocket communication.
8. Schedules expired guest-session cleanup.

The backend validates required environment variables during startup. Missing required configuration prevents the application from starting.

The PostgreSQL connection is established using a shared connection pool from `pg`.

## 4. Authentication and Authorization

QuestAI supports three authentication approaches:

- Email and password authentication.
- Google and GitHub OAuth authentication.
- Temporary guest sessions.

### Email and Password Authentication

Users can register and log in using their email address and password.

The backend handles:

- User registration.
- Password verification.
- JWT generation.
- Email verification through OTP.
- Password reset through OTP.
- Logout and authentication checks.

Passwords are stored as hashes rather than plaintext values.

### JWT Authentication

After successful authentication, the backend generates a JWT containing the user's ID.

The token is stored in an HTTP-only cookie named:

```text
token
```

The cookie is configured with:

- HTTP-only access.
- Secure transmission in production.
- Appropriate SameSite settings.
- A seven-day expiration.

The `userAuth` middleware verifies the JWT and attaches the authenticated user ID to the Express request.

### Google and GitHub OAuth

Passport.js is used to implement Google and GitHub OAuth strategies.

The backend:

1. Redirects users to the selected provider.
2. Handles the OAuth callback.
3. Retrieves the provider's user information.
4. Finds an existing linked identity or associates the provider with an existing account.
5. Creates a user and identity when necessary.
6. Issues a JWT after successful authentication.

External provider identities are stored in `common.identities`, while account information is stored in `common.users`.

### Guest Sessions

QuestAI also supports temporary guest sessions.

Guest authentication uses a JWT containing the guest user's ID and a guest indicator.

The backend verifies both the JWT and the corresponding database record. A guest session is accepted only when the user exists and its expiration time has not passed.

The `userOrGuestAuth` middleware supports both authenticated users and guest sessions.

Guest sessions are periodically cleaned up. When a guest session expires:

1. The backend removes the guest user's uploaded-file storage.
2. The guest user record is deleted.
3. Related database records are removed through foreign-key cascading.

### Internal Service Authentication

The backend also provides authentication for trusted internal service requests.

The `internalServiceAuth` middleware validates:

- `x-internal-service-token`
- `x-user-id`

The internal token is compared using a timing-safe comparison.

This mechanism allows trusted services, such as the AI service and MCP integrations, to access protected backend functionality on behalf of a specific user.

## 5. API Routes

The backend exposes application APIs through Express routers.

| Base route | Responsibility |
|---|---|
| `/api/auth` | Registration, login, logout, email verification, password reset, and guest sessions. |
| `/api/user` | Authenticated user information. |
| `/api/oauth` | Google and GitHub authentication and Google Drive OAuth integration. |
| `/api/studyquest/domains` | Domain and subdomain management. |
| `/api/studyquest/files` | File upload, retrieval, copying, deletion, and search. |
| `/api/studyquest/notes` | Note creation, retrieval, updates, deletion, and PDF downloads. |
| `/api/studyquest/chat` | AI requests, test-answer submission, and conversation history management. |

Authentication middleware is applied according to the requirements of each route. Browser requests, guest requests, and trusted internal service requests use the appropriate authentication mechanisms.

## 6. WebSocket Communication

The backend uses the `ws` library to provide real-time communication between the frontend and Express server.

The WebSocket server is attached to the same HTTP server as Express.

WebSocket connections are accepted only when the request origin matches the configured frontend origin.

The frontend establishes a WebSocket connection when the application loads, regardless of the user's authentication status. The backend supports both anonymous and authenticated connections and applies identity and authorization checks when processing user-specific operations.

### Authentication

WebSocket connections support:

- Registered users authenticated through the JWT cookie.
- Guest users authenticated through a guest JWT supplied as a WebSocket subprotocol.
- Anonymous connections where no authentication token is supplied.

Registered and guest identities are validated before processing authenticated operations.

### Chat Communication

When the frontend sends a chat request, the backend:

1. Parses and validates the incoming JSON message.
2. Validates the query and conversation ID.
3. Saves the conversation and user message for registered users.
4. Forwards the request to the AI service.
5. Receives streamed response events.
6. Forwards generated text to the frontend through WebSocket messages.
7. Saves the completed assistant response for registered users.
8. Sends the completed response to the frontend.

The frontend receives message types such as:

| Message type | Purpose |
|---|---|
| `chat_delta` | Delivers incremental AI-generated text. |
| `chat_response` | Delivers the completed AI response. |
| `error` | Reports an error during request processing. |

Guest chat requests are supported, but the WebSocket chat flow does not persist their conversation messages in the registered-user conversation history.

### Test Answer Communication

The frontend submits test answers through WebSocket messages.

The backend forwards the answer to the AI service along with the test session ID and conversation ID.

The returned test response is validated and forwarded to the frontend using the `test_response` message type.

The backend requires an authenticated user for test-answer submissions.

## 7. AI Service Integration

The backend communicates with the FastAPI AI service over HTTP.

It does not establish a separate WebSocket connection with the AI service.

For chat streaming, the communication flow is:

```text
Frontend
   │
   │ WebSocket
   ▼
Express Backend
   │
   │ HTTP POST
   │ Accept: text/event-stream
   ▼
FastAPI AI Service
   │
   │ SSE events
   ▼
Express Backend
   │
   │ WebSocket messages
   ▼
Frontend
```

The backend sends chat requests to:

```text
/ai-service/chat/{conversation_id}/stream
```

It consumes Server-Sent Events (SSE) from the AI service.

The backend handles the following event types:

| SSE event | Backend handling |
|---|---|
| `delta` | Forwards generated text to the frontend. |
| `complete` | Stores the completed response and sends it to the frontend. |
| `error` | Handles the AI-service streaming error. |

For test-answer submissions, the backend sends an HTTP request to:

```text
/ai-service/test/{session_id}/answer
```

The request includes the answer, conversation ID, internal service token, and user ID.

The AI service returns the updated test state, which the backend forwards to the frontend.

## 8. RabbitMQ Integration

RabbitMQ is used for asynchronous RAG processing and progress communication.

The backend has two main messaging responsibilities:

### Publishing RAG Jobs

When a file is uploaded successfully, the backend publishes a RAG processing job to RabbitMQ.

The publisher is implemented in:

```text
messaging/rag-publisher.ts
```

The message contains:

- `file_id`
- `file_path`
- `user_id`

The backend uses the following RabbitMQ configuration:

| Component | Name |
|---|---|
| Exchange | `rag` |
| Exchange type | `direct` |
| Processing queue | `rag-pipeline` |
| Routing key | `embeddings` |

The queue is declared as durable and configured with a dead-letter exchange for retry handling.

The backend uses a confirm channel and waits for publisher confirmation before reporting successful publication.

### Receiving RAG Progress Events

The backend also consumes progress events published by the RAG worker.

The consumer is implemented in:

```text
messaging/rag-progress-consumer.ts
```

Its configuration is:

| Component | Name |
|---|---|
| Exchange | `rag` |
| Queue | `rag-progress` |
| Routing key | `progress` |

Progress events contain information such as:

- File ID.
- User ID.
- Processing stage.
- Processing status.
- Status message.

The backend validates incoming events and acknowledges messages after processing.

These events can be forwarded to the appropriate connected user through the WebSocket connection-management layer.

## 9. File Storage

The backend manages uploaded files using the local filesystem.

File-storage operations are implemented in:

```text
fileStorage.ts
```

The storage root is configured through:

```env
STUDYQUEST_STORAGE_ROOT=/absolute/path/to/storage
```

Files are organised by user and domain:

```text
storage/
└── studyquest/
    └── users/
        └── <user_id>/
            └── Domains/
                └── <domain_name>/
                    ├── document.pdf
                    └── ...
```

PostgreSQL stores file metadata and relative storage paths, while the actual uploaded file contents are stored on disk.

The backend supports:

- Creating user and domain directories.
- Saving uploaded files.
- Copying files.
- Listing files and subdirectories.
- Deleting files and domain storage.
- Renaming domain directories.
- Temporary domain-storage backups and restoration.

File uploads use Multer's memory storage before the backend saves the file to the configured storage directory.

The maximum supported file upload size is 50 MB.

For Docker deployment, the storage directory must be mounted as persistent storage. The RAG worker must also have access to the same uploaded-file storage directory to process files.

## 10. Google Drive OAuth Integration

The backend acts as the bridge between the frontend and the AI service during Google Drive OAuth authorization.

The flow is:

1. The frontend requests Google Drive authorization.
2. The backend authenticates the user.
3. The backend forwards the authorization request to the AI service using internal service authentication.
4. The AI service initiates the MCP OAuth flow and returns the authorization URL.
5. The frontend redirects the user to Google.
6. Google redirects the browser to the backend callback endpoint.
7. The backend forwards the authorization code and state to the AI service.
8. The AI service completes the OAuth exchange and stores the user's credentials.
9. The backend redirects the user back to the frontend.

The backend also provides an endpoint for disconnecting Google Drive.

The backend does not directly manage the Google Drive MCP OAuth token exchange. That responsibility belongs to the AI service and its MCP integration.

## 11. Database Integration

The backend uses PostgreSQL through the `pg` library and a shared connection pool.

It accesses the `common` and `studyquest` schemas for:

- User accounts and identities.
- Guest sessions.
- Domains and subdomains.
- Uploaded-file metadata.
- Notes.
- Conversations and messages.
- MCP-related application data where required.

Database schema changes are managed through the migration runner located at:

```text
src/db/migrate.ts
```

The SQL migration files are maintained separately under:

```text
platform/database/migrations/
```

Refer to [Database](database.md) for the schema, relationships, and migration details.

## 12. Graceful Shutdown

The backend handles termination signals and performs an orderly shutdown.

The shutdown process includes:

1. Stopping scheduled guest-session cleanup.
2. Stopping acceptance of new HTTP connections.
3. Closing active WebSocket connections.
4. Stopping and closing the RabbitMQ progress consumer.
5. Closing the PostgreSQL connection pool.

This helps release application resources when the backend container or process is stopped.

## 13. Running the Backend

From the backend directory:

```bash
cd platform/backend
npm ci
npm run dev
```

The backend runs on the port configured through the `PORT` environment variable, which defaults to `4000`.

For environment-variable configuration, refer to [Environment Variables](environment-variables.md).

For the complete local development setup, refer to [Development Setup](development-setup.md).