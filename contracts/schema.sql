-- Planned worker mapping: asteroid_id -> asteroid_id; source = nasa for current producer.
-- is_close is computed by the worker; threshold is not yet agreed.
CREATE TABLE IF NOT EXISTS asteroids (
    asteroid_id            TEXT             NOT NULL,
    approach_date     DATE             NOT NULL,
    name              TEXT             NOT NULL,
    diameter_min_km   DOUBLE PRECISION NOT NULL,
    diameter_max_km   DOUBLE PRECISION NOT NULL,
    velocity_kmh      DOUBLE PRECISION NOT NULL,
    miss_distance_km  DOUBLE PRECISION NOT NULL,
    is_hazardous      BOOLEAN          NOT NULL,
    is_close          BOOLEAN          NOT NULL,
    source            TEXT             NOT NULL CHECK (source IN ('nasa', 'simulator')),
    version           INTEGER          NOT NULL DEFAULT 1,
    first_seen_at     TIMESTAMPTZ      NOT NULL DEFAULT now(),
    changed_at        TIMESTAMPTZ      NOT NULL DEFAULT now(),
    PRIMARY KEY (asteroid_id, approach_date)
);

CREATE INDEX IF NOT EXISTS idx_asteroids_changed_at    ON asteroids (changed_at);
CREATE INDEX IF NOT EXISTS idx_asteroids_approach_date ON asteroids (approach_date);

CREATE TABLE IF NOT EXISTS failed_records (
    id           BIGSERIAL   PRIMARY KEY,
    received_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
    message_id   TEXT,
    source       TEXT,
    error_type   TEXT        NOT NULL,
    reason       TEXT        NOT NULL,
    raw_payload  TEXT,
    attempts     INTEGER     NOT NULL DEFAULT 1
);
