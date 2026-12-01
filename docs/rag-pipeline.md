# RAG Pipeline

## 1. Overview

QuestAI uses a Retrieval-Augmented Generation (RAG) pipeline to process uploaded study materials and make their content searchable by the AI service.

The pipeline is handled asynchronously by a dedicated Python RAG worker. The Express backend publishes processing jobs through RabbitMQ, and the worker processes uploaded files, generates embeddings, and stores the resulting chunks in PostgreSQL.

The AI service later retrieves relevant chunks when handling study and test requests.

## 2. High-Level Workflow

The RAG pipeline consists of the following stages:

1. A user uploads a supported file through the frontend.
2. The Express backend saves the file to persistent file storage.
3. File metadata is stored in PostgreSQL.
4. The backend publishes a RAG processing job to RabbitMQ.
5. The RAG worker consumes the job and processes the file.
6. The extracted content is cleaned and split into chunks.
7. Embeddings are generated for each chunk.
8. Chunks, embeddings, and metadata are stored in PostgreSQL.
9. The AI service retrieves relevant chunks when processing study or test requests.

## 3. File Upload and Job Publishing

File uploads are handled by the Express backend.

Supported file formats:

- PDF (`.pdf`)
- Microsoft Word (`.docx`)
- Plain text (`.txt`)
- Markdown (`.md`)

The maximum upload size is 50 MB.

After validating the upload, the backend:

1. Validates the user's domain and optional subdomain.
2. Saves the physical file under the user's storage directory.
3. Inserts the file metadata into `studyquest.files`.
4. Publishes a RAG job to RabbitMQ.

The physical file is stored using a relative path from `STUDYQUEST_STORAGE_ROOT`. PostgreSQL stores this relative path in the `storage_path` column.

The RAG job contains:

- `file_id`
- `file_path`
- `file_name`
- `user_id`

Jobs are published only after the file and its database metadata have been successfully created.

Copied files are also submitted to the RAG pipeline.

## 4. RabbitMQ Job Processing

RabbitMQ handles asynchronous communication between the backend and the RAG worker.

The backend publishes jobs to the `rag` direct exchange using the `embeddings` routing key.

### Main processing queue

| Component | Name |
|---|---|
| Exchange | `rag` |
| Queue | `rag-pipeline` |
| Routing key | `embeddings` |

The backend declares the main exchange and processing queue when publishing jobs.

The RAG worker declares and consumes from the same queue.

### Retry and dead-letter queues

The RAG worker manages its own retry and dead-letter processing configuration.

| Component | Name | Purpose |
|---|---|---|
| Retry queue | `rag-retry` | Temporarily holds failed jobs before retrying. |
| Dead-letter queue | `rag-dlq` | Stores jobs that cannot be processed successfully. |

The retry queue uses a message TTL of 5 seconds. After the TTL expires, RabbitMQ routes the message back to the main processing queue.

The worker allows a maximum of three processing attempts.

- Successful jobs are acknowledged.
- Failed jobs are rejected and routed to the retry queue.
- Jobs that reach the maximum retry count are published to the dead-letter queue.
- Invalid job messages are sent directly to the dead-letter queue.

The worker uses manual message acknowledgement so that jobs are acknowledged only after successful processing.

## 5. RAG Worker

The RAG worker is a separate Python application that consumes processing jobs from RabbitMQ.

Its pipeline is divided into the following stages:

### 5.1 File Loading

The worker resolves the file path against `STUDYQUEST_STORAGE_ROOT` when the job contains a relative path.

It also verifies that the resolved path remains inside the configured storage directory.

File loading is handled according to the file extension:

| File format | Loader |
|---|---|
| PDF | Docling |
| DOCX | Docx2txt |
| TXT | TextLoader |
| Markdown | TextLoader |

For PDF documents, Docling extracts document content and structure. The loader groups extracted content into sections and preserves section headings as metadata. Page headers and footers are excluded.

### 5.2 Text Cleaning

Extracted content is cleaned before chunking.

The cleaning process:

- Removes null characters.
- Normalizes whitespace.
- Preserves document metadata.

### 5.3 Chunking

The worker uses LangChain's `RecursiveCharacterTextSplitter` to split documents into smaller chunks.

Current configuration:

| Parameter | Value |
|---|---:|
| Chunk size | 1,000 characters |
| Chunk overlap | 200 characters |

Each chunk receives a `chunk_index` in its metadata.

Chunk overlap helps preserve context across neighbouring chunks.

### 5.4 Embedding Generation

The worker generates embeddings using:

`sentence-transformers/all-MiniLM-L6-v2`

Each chunk is converted into a 384-dimensional vector.

The same embedding model is used by the AI service when generating query embeddings, ensuring that document and query vectors use the same embedding space.

### 5.5 Database Storage

The worker stores the processed chunks in the `studyquest.chunks` table.

Each record contains:

| Column | Description |
|---|---|
| `file_id` | Reference to the uploaded file. |
| `chunk_index` | Position of the chunk within the file. |
| `content` | Extracted chunk text. |
| `embedding` | 384-dimensional embedding vector. |
| `metadata` | Additional document and chunk information. |

The worker uses `(file_id, chunk_index)` as the conflict key and skips duplicate records using `ON CONFLICT DO NOTHING`.

Database writes are committed after the chunks have been processed. Failed transactions are rolled back.

If a document contains no usable text, embedding generation and storage are skipped.

The worker currently processes one document at a time, using a single worker thread and a RabbitMQ prefetch count of one.

## 6. Progress Reporting

The RAG worker publishes progress events through RabbitMQ so the frontend can receive updates while a file is being processed.

Progress events use:

| Component | Name |
|---|---|
| Exchange | `rag` |
| Queue | `rag-progress` |
| Routing key | `progress` |

The worker reports progress for stages such as:

- Loading
- Cleaning
- Chunking
- Embedding
- Storing
- Pipeline completion or failure

Each progress event contains:

- `file_id`
- `user_id`
- `stage`
- `status`
- `message`

The Express backend consumes these events and forwards them to the corresponding user through the existing WebSocket connection.

Progress reporting is supplementary. If the progress publisher cannot connect to RabbitMQ or publish an event, the worker continues processing the RAG job.

## 7. Retrieval

The AI service retrieves relevant chunks when processing study and test requests.

Retrieval is implemented in `core/retrieval.py`.

The retrieval process:

1. Generates an embedding for the user's query.
2. Restricts the search to the file IDs selected by the relevant workflow.
3. Performs vector similarity search using pgvector.
4. Performs PostgreSQL full-text search.
5. Combines the two result rankings.
6. Returns the highest-ranked chunks and their source metadata.

### Vector similarity search

The query uses pgvector's cosine-distance operator:

`<=>`

Similarity is calculated as:

`1 - cosine_distance`

The vector search retrieves up to 20 candidate chunks.

### Full-text search

PostgreSQL full-text search uses:

- `to_tsvector('english', ...)`
- `plainto_tsquery('english', ...)`
- `ts_rank_cd(...)`

Both chunk content and document heading metadata are considered during text search.

The full-text search also retrieves up to 20 candidates.

### Result ranking

The retrieval implementation combines vector and text rankings using Reciprocal Rank Fusion (RRF).

The ranking contribution from each result is calculated using:

`1 / (60 + rank)`

The combined results are sorted by their retrieval score, and up to 15 chunks are returned.

The retrieved content and source metadata are passed to the study or test workflow.

## 8. Database and Vector Storage

PostgreSQL stores file metadata, document chunks, embeddings, and associated metadata.

The `studyquest.chunks` table uses pgvector's `vector(384)` data type for embeddings.

The database migrations enable the pgvector extension and create the chunk table with a unique constraint on `(file_id, chunk_index)`.

The current migrations do not define an HNSW or IVFFlat vector index. The cosine-distance retrieval query works without one; a vector index can be considered later if dataset size and retrieval performance justify it.

## 9. Storage and Deployment Considerations

Uploaded files are stored on the filesystem, while their metadata and processed chunks are stored in PostgreSQL.

The backend and RAG worker must be able to access the same uploaded-file storage directory because the backend publishes relative file paths and the worker resolves those paths against `STUDYQUEST_STORAGE_ROOT`.


**Deployment configuration:** The backend and RAG worker share the same uploaded-file storage directory through a Docker bind mount.

Both services mount the host directory `../storage/studyquest/users` at `/app/storage/studyquest/users` and use the same `STUDYQUEST_STORAGE_ROOT` configuration.

This allows the RAG worker to resolve file paths published by the backend and access the original uploaded files.

The uploaded-file storage directory persists on the host independently of the application containers. PostgreSQL data and other persistent service data are maintained through Docker volumes.

## 10. Running the RAG Worker

The RAG worker uses Python 3.13 and `uv` for dependency management.

From the repository root:

```bash
cd platform/rag-worker
uv sync
uv run python worker.py
```

The worker requires the following environment configuration:

- RabbitMQ connection URL.
- PostgreSQL connection details.
- `STUDYQUEST_STORAGE_ROOT`.

Environment variables are documented in [Environment Variables](environment-variables.md).