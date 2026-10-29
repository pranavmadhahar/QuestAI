ALTER TABLE common.users
ADD COLUMN is_guest BOOLEAN NOT NULL DEFAULT FALSE,
ADD COLUMN guest_expires_at TIMESTAMPTZ;

CREATE INDEX idx_guest_users_expiry
ON common.users (guest_expires_at)
WHERE is_guest = TRUE;