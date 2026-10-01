DROP TABLE studyquest.chunks;
DROP TABLE studyquest.files;
DROP TABLE studyquest.subdomains;
DROP TABLE studyquest.domains;


CREATE EXTENSION IF NOT EXISTS vector;


CREATE TABLE IF NOT EXISTS studyquest.domains (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INT NOT NULL
        REFERENCES common.users(id)
        ON DELETE CASCADE,

    name TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, name),
    UNIQUE (user_id, id)
);


CREATE TABLE IF NOT EXISTS studyquest.subdomains (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INT NOT NULL
        REFERENCES common.users(id)
        ON DELETE CASCADE,

    domain_id INT NOT NULL,

    parent_id INT,

    name TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (user_id, id),

    FOREIGN KEY (user_id, domain_id)
        REFERENCES studyquest.domains(user_id, id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id, parent_id)
        REFERENCES studyquest.subdomains(user_id, id)
        ON DELETE CASCADE
);


CREATE TABLE IF NOT EXISTS studyquest.files (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INT NOT NULL
        REFERENCES common.users(id)
        ON DELETE CASCADE,

    domain_id INT NOT NULL,

    subdomain_id INT,

    name TEXT NOT NULL,
    file_type TEXT NOT NULL,
    storage_path TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    FOREIGN KEY (user_id, domain_id)
        REFERENCES studyquest.domains(user_id, id)
        ON DELETE CASCADE,

    FOREIGN KEY (user_id, subdomain_id)
        REFERENCES studyquest.subdomains(user_id, id)
        ON DELETE CASCADE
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

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (file_id, chunk_index)
);