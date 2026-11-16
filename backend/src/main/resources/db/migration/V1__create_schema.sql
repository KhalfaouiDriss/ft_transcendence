CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE users (
    id                UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    first_name        VARCHAR(50)  NOT NULL,
    last_name         VARCHAR(50)  NOT NULL,
    nickname          VARCHAR(10)  NOT NULL,
    email             VARCHAR(255) NOT NULL,
    password_hash     VARCHAR(255),
    avatar_url        VARCHAR(500),
    oauth_provider    VARCHAR(20),
    oauth_id          VARCHAR(255),
    is_2fa_enabled    BOOLEAN      NOT NULL DEFAULT FALSE,
    two_factor_secret VARCHAR(255),
    email_verified    BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMP    NOT NULL DEFAULT now(),
    updated_at        TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE TABLE categories (
    id        BIGSERIAL    PRIMARY KEY,
    name      VARCHAR(100) NOT NULL,
    slug      VARCHAR(100) NOT NULL,
    parent_id BIGINT       REFERENCES categories(id) ON DELETE SET NULL,
    CONSTRAINT uq_categories_slug UNIQUE (slug),
    CONSTRAINT uq_categories_id_parent UNIQUE (id, parent_id)
);

CREATE TABLE questions (
    id          UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    content     TEXT         NOT NULL,
    category_id BIGINT       REFERENCES categories(id),
    created_at  TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE TABLE answers (
    id          UUID    PRIMARY KEY DEFAULT gen_random_uuid(),
    question_id UUID    NOT NULL REFERENCES questions(id) ON DELETE CASCADE,
    content     TEXT    NOT NULL,
    is_correct  BOOLEAN NOT NULL DEFAULT FALSE
);

CREATE TABLE rooms (
    id            UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    name          VARCHAR(100),
    code          VARCHAR(10) NOT NULL,
    host_id       UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    status        VARCHAR(20) NOT NULL DEFAULT 'WAITING',
    is_public     BOOLEAN     NOT NULL DEFAULT TRUE,
    is_private    BOOLEAN     NOT NULL DEFAULT FALSE,
    min_players   INT         NOT NULL DEFAULT 1,
    max_players   INT                  DEFAULT 10,
    question_count INT                 DEFAULT 5,
    category_id   BIGINT      NOT NULL REFERENCES categories(id),
    subcategory_id BIGINT     NOT NULL REFERENCES categories(id),
    created_at    TIMESTAMP   NOT NULL DEFAULT now(),
    CONSTRAINT uq_rooms_code   UNIQUE (code),
    CONSTRAINT fk_rooms_subcategory_parent
        FOREIGN KEY (subcategory_id, category_id) REFERENCES categories(id, parent_id),
    CONSTRAINT chk_room_status CHECK (status IN ('WAITING', 'IN_PROGRESS', 'FINISHED', 'DISBANDED')),
    CONSTRAINT chk_min_players CHECK (min_players >= 1)
);

CREATE TABLE room_participants (
    id                  UUID      PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id             UUID      NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    user_id             UUID      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    joined_at           TIMESTAMP NOT NULL DEFAULT now(),
    is_ready            BOOLEAN   NOT NULL DEFAULT FALSE,
    previous_global_rank INT,
    new_global_rank      INT,
    CONSTRAINT uq_room_participant UNIQUE (room_id, user_id),
    CONSTRAINT chk_room_participants_previous_global_rank
        CHECK (previous_global_rank IS NULL OR previous_global_rank > 0),
    CONSTRAINT chk_room_participants_new_global_rank
        CHECK (new_global_rank IS NULL OR new_global_rank > 0)
);

CREATE TABLE games (
    id                UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    room_id           UUID        NOT NULL REFERENCES rooms(id) ON DELETE CASCADE,
    status            VARCHAR(20) NOT NULL DEFAULT 'IN_PROGRESS',
    started_at        TIMESTAMP   NOT NULL DEFAULT now(),
    ended_at          TIMESTAMP,
    stats_recorded_at TIMESTAMP,
    CONSTRAINT uq_game_room   UNIQUE (room_id),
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
    user_id          UUID      NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    answer_id        UUID               REFERENCES answers(id),
    answered_at      TIMESTAMP,
    is_correct       BOOLEAN   NOT NULL DEFAULT FALSE,
    points_earned    INT       NOT NULL DEFAULT 0,
    time_taken_ms    INTEGER   NOT NULL DEFAULT 0,
    CONSTRAINT uq_game_answer UNIQUE (game_question_id, user_id)
);

CREATE TABLE player_stats (
    user_id         UUID      PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    total_score     BIGINT    NOT NULL DEFAULT 0,
    total_wins      INT       NOT NULL DEFAULT 0,
    total_rooms     INT       NOT NULL DEFAULT 0,
    total_answers   BIGINT    NOT NULL DEFAULT 0,
    correct_answers BIGINT    NOT NULL DEFAULT 0,
    updated_at      TIMESTAMP NOT NULL DEFAULT now(),
    CONSTRAINT chk_player_stats_non_negative
        CHECK (total_score >= 0 AND total_wins >= 0 AND total_rooms >= 0
            AND total_answers >= 0 AND correct_answers >= 0),
    CONSTRAINT chk_player_stats_wins CHECK (total_wins <= total_rooms),
    CONSTRAINT chk_player_stats_answers CHECK (correct_answers <= total_answers)
);

CREATE TABLE player_category_stats (
    user_id         UUID   NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    category_id     BIGINT NOT NULL REFERENCES categories(id),
    total_score     BIGINT NOT NULL DEFAULT 0,
    total_games     INT    NOT NULL DEFAULT 0,
    total_wins      INT    NOT NULL DEFAULT 0,
    total_answers   BIGINT NOT NULL DEFAULT 0,
    correct_answers BIGINT NOT NULL DEFAULT 0,
    PRIMARY KEY (user_id, category_id),
    CONSTRAINT chk_player_category_stats_non_negative
        CHECK (total_score >= 0 AND total_games >= 0 AND total_wins >= 0
            AND total_answers >= 0 AND correct_answers >= 0),
    CONSTRAINT chk_player_category_stats_wins CHECK (total_wins <= total_games),
    CONSTRAINT chk_player_category_stats_answers CHECK (correct_answers <= total_answers)
);

CREATE TABLE email_verification_tokens (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_hash    VARCHAR(64)  NOT NULL,
    expires_at   TIMESTAMP    NOT NULL,
    used         BOOLEAN      NOT NULL DEFAULT FALSE,
    attempt_count INTEGER     NOT NULL DEFAULT 0,
    created_at   TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE TABLE password_reset_tokens (
    id           UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id      UUID         NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    code_hash    VARCHAR(64)  NOT NULL,
    expires_at   TIMESTAMP    NOT NULL,
    used         BOOLEAN      NOT NULL DEFAULT FALSE,
    attempt_count INTEGER     NOT NULL DEFAULT 0,
    created_at   TIMESTAMP    NOT NULL DEFAULT now()
);

CREATE TABLE user_achievements (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id        UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    achievement_id VARCHAR(50) NOT NULL,
    unlocked_at    TIMESTAMP   NOT NULL DEFAULT now(),
    CONSTRAINT uq_user_achievement UNIQUE (user_id, achievement_id)
);

CREATE UNIQUE INDEX uq_users_email_normalized
    ON users (lower(email));

CREATE UNIQUE INDEX uq_users_nickname_case_insensitive
    ON users (lower(nickname));

CREATE UNIQUE INDEX uq_active_email_verification_token
    ON email_verification_tokens (user_id)
    WHERE used = FALSE;

CREATE UNIQUE INDEX uq_active_password_reset_token
    ON password_reset_tokens (user_id)
    WHERE used = FALSE;

CREATE INDEX idx_rooms_public_waiting     ON rooms(is_public, status) WHERE status = 'WAITING';
CREATE INDEX idx_questions_category       ON questions(category_id);
CREATE INDEX idx_room_participants_room   ON room_participants(room_id);
CREATE INDEX idx_game_answers_question    ON game_answers(game_question_id);
CREATE INDEX idx_game_answers_user        ON game_answers(user_id);
CREATE INDEX idx_game_questions_question  ON game_questions(question_id);
CREATE INDEX idx_verification_tokens_user ON email_verification_tokens(user_id);
CREATE INDEX idx_password_reset_tokens_user ON password_reset_tokens(user_id);
CREATE INDEX idx_pending_users_cleanup
    ON users(created_at)
    WHERE email_verified = FALSE;
CREATE INDEX idx_user_achievements_user ON user_achievements(user_id);
CREATE INDEX idx_player_stats_score ON player_stats(total_score DESC);
CREATE INDEX idx_player_stats_leaderboard
    ON player_stats(total_score DESC, total_rooms ASC, user_id);
CREATE INDEX idx_player_category_stats_category_score
    ON player_category_stats(category_id, total_score DESC, total_games ASC);

INSERT INTO categories (name, slug, parent_id) VALUES
    ('Science', 'science', NULL),
    ('History', 'history', NULL),
    ('Geography', 'geography', NULL),
    ('Technology', 'technology', NULL),
    ('Sports', 'sports', NULL),
    ('Entertainment', 'entertainment', NULL),
    ('General Knowledge', 'general-knowledge', NULL);

INSERT INTO categories (name, slug, parent_id)
VALUES
    ('Physics', 'physics',
     (SELECT id FROM categories WHERE slug = 'science')),
    ('Chemistry', 'chemistry',
     (SELECT id FROM categories WHERE slug = 'science')),
    ('Biology', 'biology',
     (SELECT id FROM categories WHERE slug = 'science')),
    ('Astronomy', 'astronomy',
     (SELECT id FROM categories WHERE slug = 'science')),
    ('Ancient History', 'ancient-history',
     (SELECT id FROM categories WHERE slug = 'history')),
    ('World War II', 'world-war-ii',
     (SELECT id FROM categories WHERE slug = 'history')),
    ('Modern History', 'modern-history',
     (SELECT id FROM categories WHERE slug = 'history')),
    ('African History', 'african-history',
     (SELECT id FROM categories WHERE slug = 'history')),
    ('World Capitals', 'world-capitals',
     (SELECT id FROM categories WHERE slug = 'geography')),
    ('Countries & Flags', 'countries-flags',
     (SELECT id FROM categories WHERE slug = 'geography')),
    ('Rivers & Mountains', 'rivers-mountains',
     (SELECT id FROM categories WHERE slug = 'geography')),
    ('Maps', 'maps',
     (SELECT id FROM categories WHERE slug = 'geography')),
    ('Programming', 'programming',
     (SELECT id FROM categories WHERE slug = 'technology')),
    ('Artificial Intelligence', 'artificial-intelligence',
     (SELECT id FROM categories WHERE slug = 'technology')),
    ('Internet & Web', 'internet-web',
     (SELECT id FROM categories WHERE slug = 'technology')),
    ('c language', 'c',
     (SELECT id FROM categories WHERE slug = 'technology')),
    ('Football', 'football',
     (SELECT id FROM categories WHERE slug = 'sports')),
    ('Basketball', 'basketball',
     (SELECT id FROM categories WHERE slug = 'sports')),
    ('Olympics', 'olympics',
     (SELECT id FROM categories WHERE slug = 'sports')),
    ('Tennis', 'tennis',
     (SELECT id FROM categories WHERE slug = 'sports')),
    ('Movies', 'movies',
     (SELECT id FROM categories WHERE slug = 'entertainment')),
    ('Music', 'music',
     (SELECT id FROM categories WHERE slug = 'entertainment')),
    ('Video Games', 'video-games',
     (SELECT id FROM categories WHERE slug = 'entertainment')),
    ('Television', 'television',
     (SELECT id FROM categories WHERE slug = 'entertainment')),
    ('Trivia', 'trivia',
     (SELECT id FROM categories WHERE slug = 'general-knowledge')),
    ('Logic Puzzles', 'logic-puzzles',
     (SELECT id FROM categories WHERE slug = 'general-knowledge')),
    ('Famous People', 'famous-people',
     (SELECT id FROM categories WHERE slug = 'general-knowledge')),
    ('Inventions', 'inventions',
     (SELECT id FROM categories WHERE slug = 'general-knowledge'));
