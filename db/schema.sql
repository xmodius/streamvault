-- =============================================================
-- Streaming Platform Database Schema
-- PostgreSQL 15+
-- =============================================================

-- ─────────────────────────────────────────────────────────────
-- EXTENSIONS
-- ─────────────────────────────────────────────────────────────
CREATE EXTENSION IF NOT EXISTS "pgcrypto";   -- gen_random_uuid()
CREATE EXTENSION IF NOT EXISTS "citext";     -- case-insensitive text for email

-- ─────────────────────────────────────────────────────────────
-- ENUM TYPES
-- ─────────────────────────────────────────────────────────────
CREATE TYPE subscription_tier_enum AS ENUM ('free', 'basic', 'standard', 'premium');
CREATE TYPE content_type_enum      AS ENUM ('movie', 'series', 'episode');
CREATE TYPE list_type_enum         AS ENUM ('watchlist', 'favorites', 'completed');


-- =============================================================
-- TABLE: users
-- =============================================================
CREATE TABLE users (
    id                UUID            PRIMARY KEY DEFAULT gen_random_uuid(),
    email             CITEXT          NOT NULL,
    password_hash     TEXT            NOT NULL,
    display_name      VARCHAR(100),
    avatar_url        TEXT,
    subscription_tier subscription_tier_enum NOT NULL DEFAULT 'free',
    is_active         BOOLEAN         NOT NULL DEFAULT TRUE,
    email_verified    BOOLEAN         NOT NULL DEFAULT FALSE,
    created_at        TIMESTAMPTZ     NOT NULL DEFAULT NOW(),
    updated_at        TIMESTAMPTZ     NOT NULL DEFAULT NOW(),

    CONSTRAINT users_email_unique        UNIQUE (email),
    CONSTRAINT users_email_format        CHECK (email ~* '^[^@]+@[^@]+\.[^@]+$'),
    CONSTRAINT users_display_name_length CHECK (char_length(display_name) BETWEEN 1 AND 100)
);

CREATE INDEX idx_users_email            ON users (email);
CREATE INDEX idx_users_subscription     ON users (subscription_tier);
CREATE INDEX idx_users_created_at       ON users (created_at DESC);

COMMENT ON TABLE  users                  IS 'Registered platform users and their subscription details.';
COMMENT ON COLUMN users.password_hash    IS 'bcrypt/argon2 hash — never store plaintext.';
COMMENT ON COLUMN users.subscription_tier IS 'Controls content access level.';


-- =============================================================
-- TABLE: genres
-- =============================================================
CREATE TABLE genres (
    id    SMALLSERIAL  PRIMARY KEY,
    name  VARCHAR(50)  NOT NULL,

    CONSTRAINT genres_name_unique  UNIQUE (name),
    CONSTRAINT genres_name_nonempty CHECK (char_length(name) > 0)
);

CREATE INDEX idx_genres_name ON genres (name);

COMMENT ON TABLE genres IS 'Content classification tags (Action, Drama, etc.).';


-- =============================================================
-- TABLE: movies
-- =============================================================
CREATE TABLE movies (
    id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    title         VARCHAR(255)  NOT NULL,
    description   TEXT,
    release_year  SMALLINT,
    rating        NUMERIC(3, 1),
    duration_min  SMALLINT,                   -- runtime in minutes
    poster_url    TEXT,
    video_url     TEXT,
    trailer_url   TEXT,
    language      CHAR(2),                    -- ISO 639-1
    is_published  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT movies_title_nonempty    CHECK (char_length(title) > 0),
    CONSTRAINT movies_release_year_range CHECK (release_year BETWEEN 1888 AND EXTRACT(YEAR FROM NOW())::SMALLINT + 5),
    CONSTRAINT movies_rating_range      CHECK (rating BETWEEN 0.0 AND 10.0),
    CONSTRAINT movies_duration_positive CHECK (duration_min > 0)
);

CREATE INDEX idx_movies_title        ON movies (title);
CREATE INDEX idx_movies_release_year ON movies (release_year DESC);
CREATE INDEX idx_movies_rating       ON movies (rating DESC);
CREATE INDEX idx_movies_is_published ON movies (is_published);

-- Full-text search support
CREATE INDEX idx_movies_fts ON movies
    USING GIN (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '')));

COMMENT ON TABLE movies IS 'Stand-alone film entries with streaming metadata.';


-- =============================================================
-- TABLE: series
-- =============================================================
CREATE TABLE series (
    id            UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    title         VARCHAR(255)  NOT NULL,
    description   TEXT,
    release_year  SMALLINT,
    rating        NUMERIC(3, 1),
    poster_url    TEXT,
    banner_url    TEXT,
    trailer_url   TEXT,
    language      CHAR(2),
    status        VARCHAR(20)   NOT NULL DEFAULT 'ongoing'
                  CHECK (status IN ('ongoing', 'completed', 'cancelled', 'upcoming')),
    is_published  BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at    TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT series_title_nonempty    CHECK (char_length(title) > 0),
    CONSTRAINT series_release_year_range CHECK (release_year BETWEEN 1888 AND EXTRACT(YEAR FROM NOW())::SMALLINT + 5),
    CONSTRAINT series_rating_range      CHECK (rating BETWEEN 0.0 AND 10.0)
);

CREATE INDEX idx_series_title        ON series (title);
CREATE INDEX idx_series_release_year ON series (release_year DESC);
CREATE INDEX idx_series_rating       ON series (rating DESC);
CREATE INDEX idx_series_status       ON series (status);
CREATE INDEX idx_series_is_published ON series (is_published);

CREATE INDEX idx_series_fts ON series
    USING GIN (to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, '')));

COMMENT ON TABLE series IS 'Television/streaming series containers.';


-- =============================================================
-- TABLE: seasons
-- =============================================================
CREATE TABLE seasons (
    id             UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
    series_id      UUID        NOT NULL,
    season_number  SMALLINT    NOT NULL,
    episode_count  SMALLINT    NOT NULL DEFAULT 0,
    title          VARCHAR(255),            -- optional e.g. "Part 1"
    description    TEXT,
    poster_url     TEXT,
    release_year   SMALLINT,
    created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),

    CONSTRAINT seasons_series_fk         FOREIGN KEY (series_id) REFERENCES series (id) ON DELETE CASCADE,
    CONSTRAINT seasons_number_positive   CHECK (season_number > 0),
    CONSTRAINT seasons_episode_count_gte CHECK (episode_count >= 0),
    CONSTRAINT seasons_unique_per_series UNIQUE (series_id, season_number)
);

CREATE INDEX idx_seasons_series_id     ON seasons (series_id);
CREATE INDEX idx_seasons_number        ON seasons (series_id, season_number);

COMMENT ON TABLE seasons IS 'Ordered season groupings within a series.';


-- =============================================================
-- TABLE: episodes
-- =============================================================
CREATE TABLE episodes (
    id              UUID          PRIMARY KEY DEFAULT gen_random_uuid(),
    season_id       UUID          NOT NULL,
    episode_number  SMALLINT      NOT NULL,
    title           VARCHAR(255)  NOT NULL,
    description     TEXT,
    video_url       TEXT,
    thumbnail_url   TEXT,
    duration_min    SMALLINT,
    is_published    BOOLEAN       NOT NULL DEFAULT FALSE,
    created_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ   NOT NULL DEFAULT NOW(),

    CONSTRAINT episodes_season_fk            FOREIGN KEY (season_id) REFERENCES seasons (id) ON DELETE CASCADE,
    CONSTRAINT episodes_number_positive      CHECK (episode_number > 0),
    CONSTRAINT episodes_duration_positive    CHECK (duration_min > 0),
    CONSTRAINT episodes_unique_per_season    UNIQUE (season_id, episode_number),
    CONSTRAINT episodes_title_nonempty       CHECK (char_length(title) > 0)
);

CREATE INDEX idx_episodes_season_id    ON episodes (season_id);
CREATE INDEX idx_episodes_number       ON episodes (season_id, episode_number);
CREATE INDEX idx_episodes_is_published ON episodes (is_published);

COMMENT ON TABLE episodes IS 'Individual episode entries linked to a season.';


-- =============================================================
-- TABLE: movie_genres  (M:N junction)
-- =============================================================
CREATE TABLE movie_genres (
    movie_id  UUID      NOT NULL,
    genre_id  SMALLINT  NOT NULL,

    CONSTRAINT movie_genres_pk       PRIMARY KEY (movie_id, genre_id),
    CONSTRAINT movie_genres_movie_fk FOREIGN KEY (movie_id)  REFERENCES movies (id) ON DELETE CASCADE,
    CONSTRAINT movie_genres_genre_fk FOREIGN KEY (genre_id)  REFERENCES genres (id) ON DELETE CASCADE
);

CREATE INDEX idx_movie_genres_genre_id ON movie_genres (genre_id);

COMMENT ON TABLE movie_genres IS 'Many-to-many mapping between movies and genres.';


-- =============================================================
-- TABLE: series_genres  (M:N junction)
-- =============================================================
CREATE TABLE series_genres (
    series_id  UUID      NOT NULL,
    genre_id   SMALLINT  NOT NULL,

    CONSTRAINT series_genres_pk        PRIMARY KEY (series_id, genre_id),
    CONSTRAINT series_genres_series_fk FOREIGN KEY (series_id) REFERENCES series (id) ON DELETE CASCADE,
    CONSTRAINT series_genres_genre_fk  FOREIGN KEY (genre_id)  REFERENCES genres (id) ON DELETE CASCADE
);

CREATE INDEX idx_series_genres_genre_id ON series_genres (genre_id);

COMMENT ON TABLE series_genres IS 'Many-to-many mapping between series and genres.';


-- =============================================================
-- TABLE: watch_history
-- =============================================================
CREATE TABLE watch_history (
    id            BIGSERIAL        PRIMARY KEY,
    user_id       UUID             NOT NULL,
    content_id    UUID             NOT NULL,
    content_type  content_type_enum NOT NULL,
    watched_at    TIMESTAMPTZ      NOT NULL DEFAULT NOW(),
    -- progress as a fraction 0.0–1.0 (e.g. 0.75 = 75% watched)
    progress      NUMERIC(5, 4)    NOT NULL DEFAULT 0.0000,

    CONSTRAINT watch_history_user_fk    FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    CONSTRAINT watch_history_progress   CHECK (progress BETWEEN 0.0 AND 1.0),
    -- Partial unique: one active record per user+content pair (upsert target)
    CONSTRAINT watch_history_unique_pair UNIQUE (user_id, content_id, content_type)
);

CREATE INDEX idx_watch_history_user_id      ON watch_history (user_id);
CREATE INDEX idx_watch_history_content      ON watch_history (content_id, content_type);
CREATE INDEX idx_watch_history_watched_at   ON watch_history (user_id, watched_at DESC);

COMMENT ON TABLE  watch_history            IS 'Tracks per-user viewing progress for movies and episodes.';
COMMENT ON COLUMN watch_history.content_id IS 'UUID of either a movies.id or episodes.id row.';
COMMENT ON COLUMN watch_history.progress   IS 'Playback position as fraction 0.0 (start) to 1.0 (complete).';


-- =============================================================
-- TABLE: user_lists
-- =============================================================
CREATE TABLE user_lists (
    id            BIGSERIAL        PRIMARY KEY,
    user_id       UUID             NOT NULL,
    content_id    UUID             NOT NULL,
    content_type  content_type_enum NOT NULL,
    list_type     list_type_enum   NOT NULL DEFAULT 'watchlist',
    added_at      TIMESTAMPTZ      NOT NULL DEFAULT NOW(),

    CONSTRAINT user_lists_user_fk   FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE,
    -- A user can only add the same content to the same list once
    CONSTRAINT user_lists_unique    UNIQUE (user_id, content_id, content_type, list_type)
);

CREATE INDEX idx_user_lists_user_id   ON user_lists (user_id);
CREATE INDEX idx_user_lists_list_type ON user_lists (user_id, list_type);
CREATE INDEX idx_user_lists_content   ON user_lists (content_id, content_type);

COMMENT ON TABLE  user_lists            IS 'User-curated content lists (watchlist, favourites, completed).';
COMMENT ON COLUMN user_lists.content_id IS 'UUID of a movies.id or series.id row.';


-- =============================================================
-- TRIGGERS: auto-update updated_at columns
-- =============================================================
CREATE OR REPLACE FUNCTION set_updated_at()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$;

CREATE TRIGGER trg_users_updated_at
    BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_movies_updated_at
    BEFORE UPDATE ON movies
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_series_updated_at
    BEFORE UPDATE ON series
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_seasons_updated_at
    BEFORE UPDATE ON seasons
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();

CREATE TRIGGER trg_episodes_updated_at
    BEFORE UPDATE ON episodes
    FOR EACH ROW EXECUTE FUNCTION set_updated_at();


-- =============================================================
-- TRIGGER: keep seasons.episode_count in sync automatically
-- =============================================================
CREATE OR REPLACE FUNCTION sync_episode_count()
RETURNS TRIGGER LANGUAGE plpgsql AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE seasons SET episode_count = episode_count + 1 WHERE id = NEW.season_id;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE seasons SET episode_count = GREATEST(episode_count - 1, 0) WHERE id = OLD.season_id;
    END IF;
    RETURN NULL;
END;
$$;

CREATE TRIGGER trg_episode_count_sync
    AFTER INSERT OR DELETE ON episodes
    FOR EACH ROW EXECUTE FUNCTION sync_episode_count();


-- =============================================================
-- SEED: core genres
-- =============================================================
INSERT INTO genres (name) VALUES
    ('Action'), ('Adventure'), ('Animation'), ('Comedy'),
    ('Crime'), ('Documentary'), ('Drama'), ('Fantasy'),
    ('Horror'), ('Musical'), ('Mystery'), ('Romance'),
    ('Science Fiction'), ('Thriller'), ('Western')
ON CONFLICT (name) DO NOTHING;
