CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
    id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name        VARCHAR(50)  NOT NULL,
    last_name         VARCHAR(50)  NOT NULL,
    nickname          VARCHAR(30)  NOT NULL,
    email             VARCHAR(255) NOT NULL,
    password_hash     VARCHAR(255),               -- NULL for pure OAuth users
    avatar_url        VARCHAR(500),
    oauth_provider    VARCHAR(20),                -- 'FORTY_TWO' or NULL
    oauth_id          VARCHAR(255),
    is_2fa_enabled    BOOLEAN      NOT NULL DEFAULT FALSE,
    two_factor_secret VARCHAR(255),
    is_deleted        BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMP    NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP    NOT NULL DEFAULT now(),
    CONSTRAINT uq_users_nickname UNIQUE (nickname),
    CONSTRAINT uq_users_email    UNIQUE (email)
);

CREATE TABLE refresh_tokens (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id     UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    token_hash  VARCHAR(255) NOT NULL,
    expires_at  TIMESTAMP    NOT NULL,
    is_revoked  BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at  TIMESTAMP    NOT NULL DEFAULT now(),
    CONSTRAINT uq_refresh_token_hash UNIQUE (token_hash)
);

CREATE TABLE categories (
    id        BIGSERIAL    PRIMARY KEY,
    name      VARCHAR(100) NOT NULL,
    slug      VARCHAR(100) NOT NULL,
    parent_id BIGINT       REFERENCES categories(id) ON DELETE SET NULL,
    CONSTRAINT uq_categories_slug UNIQUE (slug)
);

CREATE TABLE questions (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    content     TEXT         NOT NULL,
    category_id BIGINT       REFERENCES categories(id),  -- NULL = AI doc question
    source      VARCHAR(20)  NOT NULL DEFAULT 'PREDEFINED',
    created_at  TIMESTAMP    NOT NULL DEFAULT now(),
    CONSTRAINT chk_question_source CHECK (source IN ('PREDEFINED', 'AI_GENERATED'))
);

CREATE TABLE answers (
    id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID    NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    content     TEXT    NOT NULL,
    is_correct  BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE rooms (
    id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    code        VARCHAR(10) NOT NULL,
    host_id     UUID        NOT NULL REFERENCES users(id),
    type        VARCHAR(20) NOT NULL,
    status      VARCHAR(20) NOT NULL DEFAULT 'WAITING',
    is_public   BOOLEAN     NOT NULL DEFAULT TRUE,
    min_players INT         NOT NULL DEFAULT 3,
    category_id BIGINT      REFERENCES categories(id),   -- NULL for DOCUMENT rooms
    created_at  TIMESTAMP   NOT NULL DEFAULT now(),
    CONSTRAINT uq_rooms_code    UNIQUE (code),
    CONSTRAINT chk_room_type    CHECK (type   IN ('STANDARD', 'DOCUMENT')),
    CONSTRAINT chk_room_status  CHECK (status IN ('WAITING', 'IN_PROGRESS', 'FINISHED', 'DISBANDED')),
    CONSTRAINT chk_min_players  CHECK (min_players >= 1)
);

CREATE TABLE room_participants (
    id        UUID      PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id   UUID      NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id   UUID      NOT NULL REFERENCES users(id),
    joined_at TIMESTAMP NOT NULL DEFAULT now(),
    is_ready  BOOLEAN   NOT NULL DEFAULT FALSE,
    CONSTRAINT uq_room_participant UNIQUE (room_id, user_id)
);

CREATE TABLE documents (
    id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id           UUID         NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    uploaded_by       UUID         NOT NULL REFERENCES users(id),
    original_filename VARCHAR(255) NOT NULL,
    storage_path      VARCHAR(500) NOT NULL,
    processing_status VARCHAR(20)  NOT NULL DEFAULT 'UPLOADED',
    created_at        TIMESTAMP    NOT NULL DEFAULT now(),
    CONSTRAINT chk_document_status CHECK (
        processing_status IN ('UPLOADED', 'PROCESSING', 'READY', 'FAILED')
    )
);

CREATE TABLE games (
    id         UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id    UUID        NOT NULL REFERENCES rooms(id),
    status     VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
    started_at TIMESTAMP   NOT NULL DEFAULT now(),
    ended_at   TIMESTAMP,
    CONSTRAINT uq_game_room  UNIQUE (room_id),
    CONSTRAINT chk_game_status CHECK (status IN ('IN_PROGRESS', 'FINISHED'))
);

CREATE TABLE game_questions (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    game_id         UUID NOT NULL REFERENCES games(id) ON DELETE CASCADE,
    question_id     UUID NOT NULL REFERENCES questions(id),
    order_index     INT  NOT NULL,
    time_limit_secs INT  NOT NULL DEFAULT 30,
    CONSTRAINT uq_game_question_order UNIQUE (game_id, order_index)
);

CREATE TABLE game_answers (
    id               UUID      PRIMARY KEY DEFAULT gen_random_uuid(),
    game_question_id UUID      NOT NULL REFERENCES game_questions(id) ON DELETE CASCADE,
    user_id          UUID      NOT NULL REFERENCES users(id),
    answer_id        UUID      REFERENCES answers(id),
    answered_at      TIMESTAMP,
    is_correct       BOOLEAN   NOT NULL DEFAULT FALSE,
    points_earned    INT       NOT NULL DEFAULT 0,
    CONSTRAINT uq_game_answer UNIQUE (game_question_id, user_id)
);

CREATE TABLE player_stats (
    user_id     UUID   PRIMARY KEY REFERENCES users(id),
    total_score BIGINT NOT NULL DEFAULT 0,
    total_wins  INT    NOT NULL DEFAULT 0,
    total_rooms INT    NOT NULL DEFAULT 0,
    updated_at  TIMESTAMP NOT NULL DEFAULT now()
);

CREATE TABLE player_category_stats (
    user_id     UUID   NOT NULL REFERENCES users(id),
    category_id BIGINT NOT NULL REFERENCES categories(id),
    total_score BIGINT NOT NULL DEFAULT 0,
    total_games INT    NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, category_id)
);

CREATE INDEX idx_rooms_public_waiting     ON rooms(is_public, status) WHERE status = 'WAITING';
CREATE INDEX idx_questions_category       ON questions(category_id, source);
CREATE INDEX idx_room_participants_room   ON room_participants(room_id);
CREATE INDEX idx_game_answers_question    ON game_answers(game_question_id);
CREATE INDEX idx_refresh_tokens_hash      ON refresh_tokens(token_hash);
CREATE INDEX idx_refresh_tokens_user      ON refresh_tokens(user_id);
CREATE INDEX idx_player_stats_score       ON player_stats(total_score DESC);