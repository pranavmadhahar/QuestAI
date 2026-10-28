CREATE TABLE studyquest.conversation_messages (
    id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    conversation_id UUID NOT NULL
        REFERENCES studyquest.conversations(id) ON DELETE CASCADE,
    role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
    content TEXT,
    response JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CHECK (
        (role = 'user' AND content IS NOT NULL AND response IS NULL)
        OR
        (role = 'assistant' AND content IS NULL AND response IS NOT NULL)
    )
);