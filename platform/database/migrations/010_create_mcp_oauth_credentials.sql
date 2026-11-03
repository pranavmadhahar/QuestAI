
CREATE TABLE IF NOT EXISTS common.mcp_oauth_credentials (
    user_id INT NOT NULL
        REFERENCES common.users(id) ON DELETE CASCADE,

    server_key TEXT NOT NULL,

    tokens BYTEA,
    client_info BYTEA,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    PRIMARY KEY (user_id, server_key)
);
