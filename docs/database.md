# Database

QuestAI uses PostgreSQL as its primary relational database. A single database is shared by the backend, AI service, and RAG worker.

PostgreSQL stores application data, authentication information, uploaded-file metadata, conversation history, document embeddings, MCP OAuth credentials, and LangGraph checkpoint data.

The database uses separate schemas to organise application data.

## 1. Database Overview

- **Database:** `questai`
- **Database engine:** PostgreSQL
- **Vector extension:** pgvector
- **Schemas:** `common` and `studyquest`

The `common` schema contains shared application data, while the `studyquest` schema contains learning and knowledge-management data.

The pgvector extension enables vector storage and similarity search for document retrieval.

## 2. Database Schemas

### Common Schema

The `common` schema stores shared application and authentication data.

| Table | Description |
|---|---|
| `users` | Stores user accounts, email addresses, password hashes, account verification information, password-reset information, and guest-session fields. |
| `identities` | Associates users with external authentication providers through provider names and provider-specific user IDs. |
| `mcp_oauth_credentials` | Stores per-user MCP OAuth token and client information as binary data. |

The `users` table acts as the central user reference for other application tables.

The `identities` table supports external authentication providers such as Google and GitHub. Each provider identity is unique.

The `mcp_oauth_credentials` table uses a composite primary key consisting of `user_id` and `server_key`, allowing credentials to be associated with individual users and MCP servers.

### StudyQuest Schema

The `studyquest` schema stores learning-related data, uploaded material, notes, and conversations.

| Table | Description |
|---|---|
| `domains` | Stores user-owned knowledge domains. |
| `subdomains` | Stores subdomains and supports nested parent-child relationships. |
| `files` | Stores uploaded-file metadata and storage paths. |
| `chunks` | Stores document chunks, embeddings, and associated metadata. |
| `notes` | Stores user-created notes and their content. |
| `conversations` | Stores user conversations and their metadata. |
| `conversation_messages` | Stores messages belonging to conversations. |

## 3. Table Relationships

The database uses foreign keys to maintain relationships and referential integrity.

The main relationships are:

- A user can have multiple authentication identities.
- A user can own multiple domains.
- A domain can contain multiple subdomains.
- Subdomains can have nested child subdomains through the self-referencing `parent_id`.
- A domain can contain multiple uploaded files.
- A file can belong to a subdomain.
- A file can contain multiple document chunks.
- A user can create multiple notes.
- A user can have multiple conversations.
- A conversation can contain multiple messages.
- A user can have multiple MCP OAuth credential records, one per MCP server key.

Foreign-key relationships use cascading deletion in the configured relationships, allowing dependent records to be removed when their referenced records are deleted.

## 4. Vector Storage and Retrieval

QuestAI uses pgvector to store and retrieve document embeddings.

The `studyquest.chunks` table stores:

| Column | Description |
|---|---|
| `file_id` | Reference to the uploaded file. |
| `chunk_index` | Position of the chunk within the document. |
| `content` | Text content of the chunk. |
| `embedding` | Vector representation of the chunk. |
| `metadata` | Additional chunk information stored as JSONB. |

The embedding column uses:

```sql
embedding vector(384) NOT NULL
```

The RAG worker generates embeddings using:

```text
sentence-transformers/all-MiniLM-L6-v2
```

This model produces 384-dimensional embeddings.

Vector similarity queries use pgvector's distance operators to retrieve relevant document chunks. The cosine distance operator is:

```sql
<=>
```

This enables semantic retrieval based on the similarity between a query embedding and stored document embeddings.

## 5. Database Migrations

Database schema changes are managed through SQL migration files located in:

```text
platform/database/migrations/
```

Migrations are numbered and executed in sequence.

### Migration History

| Migration | Purpose |
|---|---|
| `001_initial_schemas.sql` | Creates the `common` and `studyquest` schemas. |
| `002_create_users.sql` | Creates the users and identities tables. |
| `003_create_identities.sql` | Creates the identities table. |
| `004_create_studyquest_tables.sql` | Creates domains, subdomains, files, and chunks. |
| `005_revised_studyquest_tables.sql` | Revises the StudyQuest tables and their relationships. |
| `006_create_studyquest_notes.sql` | Creates the notes table. |
| `007_create_conversations.sql` | Creates the conversations table. |
| `008_create_conversation_messages.sql` | Creates the conversation messages table. |
| `009_add_guest_sessions.sql` | Adds guest-session fields and an expiry index to users. |
| `010_create_mcp_oauth_credentials.sql` | Creates the MCP OAuth credentials table. |

**Note:** Migration `005` drops and recreates the domains, subdomains, files, and chunks tables introduced by migration `004`. This is a destructive schema revision and should not be manually rerun against a database containing data that needs to be preserved.

### Migration Tracking

The migration runner creates a tracking table:

```text
public.schema_migrations
```

It records the filenames of successfully applied migrations.

Before executing a migration, the runner checks whether its filename is already recorded. Previously applied migrations are skipped.

Each migration is executed within a database transaction. If a migration fails, its transaction is rolled back.

### Running Migrations

From the backend directory:

```bash
cd platform/backend
npm run migrate
```

This executes the migration runner at:

```text
platform/backend/src/db/migrate.ts
```

The runner reads SQL files from `platform/database/migrations/` and applies them in sorted filename order.

## 6. LangGraph Checkpoint Persistence

The AI service uses LangGraph's PostgreSQL checkpointer to persist graph execution state.

It uses:

```python
AsyncPostgresSaver
```

The checkpointer is initialised during AI-service startup, and its `setup()` method prepares the required checkpoint tables.

This persistence supports the recovery and continuation of graph execution using LangGraph thread identifiers.

These checkpoint tables are managed by LangGraph and are separate from the application SQL migrations described above.

## 7. Database Configuration

Each application component receives PostgreSQL connection settings through environment variables.

| Variable | Description |
|---|---|
| `DB_HOST` | PostgreSQL hostname. |
| `DB_PORT` | PostgreSQL port. |
| `DB_NAME` | Database name. |
| `DB_USER` | Database username. |
| `DB_PASSWORD` | Database password. |

During local development, PostgreSQL is accessed through `localhost`.

During Docker deployment, application containers connect to PostgreSQL using the PostgreSQL Compose service name.

Refer to [Environment Variables](environment-variables.md) for configuration details.

## 8. Persistence

For the planned Docker deployment, PostgreSQL data will be stored in a named Docker volume:

```yaml
volumes:
  - postgres_data:/var/lib/postgresql/data
```

This volume is intended to keep database files separate from the PostgreSQL container's lifecycle. Once deployed, removing or recreating the PostgreSQL container will not remove the data stored in the named volume.

Deleting the volume itself, however, will remove the persisted database data.

Regular database backups should be maintained to protect application data.

**Deployment note:** Docker Compose and persistent-volume configurations have been prepared, but the application has not yet been deployed. These configurations will be validated during deployment.