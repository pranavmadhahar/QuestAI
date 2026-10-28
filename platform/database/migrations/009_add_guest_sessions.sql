ALTER TABLE common.users
    ADD COLUMN is_guest BOOLEAN NOT NULL DEFAULT FALSE,
    ADD COLUMN guest_session_id UUID,
    ADD COLUMN guest_expires_at TIMESTAMPTZ;

ALTER TABLE common.users
    ADD CONSTRAINT common_users_guest_session_consistency
    CHECK (
        (is_guest = FALSE AND guest_session_id IS NULL AND guest_expires_at IS NULL)
        OR
        (is_guest = TRUE AND guest_session_id IS NOT NULL AND guest_expires_at IS NOT NULL)
    );

CREATE UNIQUE INDEX common_users_guest_session_id_unique
    ON common.users (guest_session_id)
    WHERE guest_session_id IS NOT NULL;

CREATE INDEX common_users_expired_guest_sessions
    ON common.users (guest_expires_at)
    WHERE is_guest = TRUE;
