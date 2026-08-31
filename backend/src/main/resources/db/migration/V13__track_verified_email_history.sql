ALTER TABLE users ADD COLUMN has_verified_email BOOLEAN NOT NULL DEFAULT FALSE;

UPDATE users
SET has_verified_email = email_verified;

CREATE INDEX idx_pending_users_cleanup
    ON users(created_at)
    WHERE email_verified = FALSE
      AND has_verified_email = FALSE
      AND is_deleted = FALSE;
