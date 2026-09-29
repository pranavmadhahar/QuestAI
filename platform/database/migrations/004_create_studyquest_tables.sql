CREATE EXTENSION IF NOT EXISTS vector;


CREATE TABLE IF NOT EXISTS studyquest.domains (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INT NOT NULL REFERENCES common.users(id) ON DELETE CASCADE,

    name TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, name)

);

CREATE TABLE IF NOT EXISTS studyquest.subdomains (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INT NOT NULL REFERENCES common.users(id) ON DELETE CASCADE,

    domain_id INT NOT NULL REFERENCES studyquest.domains(id) ON DELETE CASCADE,

    parent_id INT REFERENCES studyquest.subdomains(id) ON DELETE CASCADE,

    name TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()

);

CREATE TABLE IF NOT EXISTS studyquest.files (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INT NOT NULL
        REFERENCES common.users(id)
        ON DELETE CASCADE,

    domain_id INT NOT NULL
        REFERENCES studyquest.domains(id)
        ON DELETE CASCADE,

    subdomain_id INT
        REFERENCES studyquest.subdomains(id)
        ON DELETE CASCADE,

    name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    storage_path TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS studyquest.chunks (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    file_id INT NOT NULL
        REFERENCES studyquest.files(id)
        ON DELETE CASCADE,

    chunk_index INT NOT NULL,

    content TEXT NOT NULL,

    embedding vector(384) NOT NULL,

    metadata JSONB NOT NULL DEFAULT '{}'::jsonb,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);