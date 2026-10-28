CREATE TABLE IF NOT EXISTS studyquest.conversations (
    id UUID PRIMARY KEY,

    user_id INT NOT NULL
        REFERENCES common.users(id)
        ON DELETE CASCADE,

    title TEXT NOT NULL DEFAULT 'New chat',

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_conversations_user_updated
    ON studyquest.conversations (user_id, updated_at DESC);
