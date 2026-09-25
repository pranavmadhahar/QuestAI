CREATE TABLE IF NOT EXISTS common.users (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_hash TEXT,

    verify_otp TEXT,
    verify_otp_expires_at TIMESTAMPTZ,

    is_account_verified BOOLEAN NOT NULL DEFAULT FALSE,

    reset_otp TEXT,
    reset_otp_expires_at TIMESTAMPTZ,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE common.identities (
    id INT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,

    user_id INT NOT NULL REFERENCES common.users(id) ON DELETE CASCADE,

    provider TEXT NOT NULL,
    provider_id TEXT NOT NULL,

    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    UNIQUE (provider, provider_id)
);