CREATE TABLE IF NOT EXISTS common.identities (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INT NOT NULL REFERENCES common.users(id) ON DELETE CASCADE,

    provider TEXT NOT NULL,
    provider_id TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (provider, provider_id)
);