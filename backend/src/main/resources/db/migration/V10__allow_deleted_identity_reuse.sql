-- Deleted accounts should not reserve their email address or nickname.
ALTER TABLE users DROP CONSTRAINT IF EXISTS uq_users_email;
ALTER TABLE users DROP CONSTRAINT IF EXISTS uq_users_nickname;

DROP INDEX IF EXISTS uq_users_email_normalized;
DROP INDEX IF EXISTS uq_users_nickname_case_insensitive;

CREATE UNIQUE INDEX uq_users_email_normalized
    ON users (lower(email))
    WHERE is_deleted = FALSE;

CREATE UNIQUE INDEX uq_users_nickname_case_insensitive
    ON users (lower(nickname))
    WHERE is_deleted = FALSE;
