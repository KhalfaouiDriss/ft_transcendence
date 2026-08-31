DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM users GROUP BY lower(btrim(email)) HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Cannot normalize users.email: case-insensitive duplicates exist';
    END IF;

    IF EXISTS (
        SELECT 1 FROM users GROUP BY lower(btrim(nickname)) HAVING count(*) > 1
    ) THEN
        RAISE EXCEPTION 'Cannot enforce case-insensitive nicknames: duplicates exist';
    END IF;
END $$;

UPDATE users SET email = lower(btrim(email));

CREATE UNIQUE INDEX uq_users_email_normalized ON users (lower(email));
CREATE UNIQUE INDEX uq_users_nickname_case_insensitive ON users (lower(nickname));

-- Existing plaintext codes are deliberately invalidated during the security migration.
DELETE FROM email_verification_tokens;
ALTER TABLE email_verification_tokens DROP COLUMN code;
ALTER TABLE email_verification_tokens ADD COLUMN code_hash VARCHAR(64) NOT NULL;
ALTER TABLE email_verification_tokens ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX uq_active_email_verification_token
    ON email_verification_tokens (user_id) WHERE used = FALSE;

DELETE FROM password_reset_tokens;
ALTER TABLE password_reset_tokens DROP COLUMN code;
ALTER TABLE password_reset_tokens ADD COLUMN code_hash VARCHAR(64) NOT NULL;
ALTER TABLE password_reset_tokens ADD COLUMN attempt_count INTEGER NOT NULL DEFAULT 0;
CREATE UNIQUE INDEX uq_active_password_reset_token
    ON password_reset_tokens (user_id) WHERE used = FALSE;
