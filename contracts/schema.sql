CREATE TABLE IF NOT EXISTS asteroids (

    asteroid_id TEXT NOT NULL,
    approach_date DATE NOT NULL,
    name TEXT NOT NULL,

    absolute_magnitude_h DOUBLE PRECISION,

    diameter_min_km DOUBLE PRECISION NOT NULL,
    diameter_max_km DOUBLE PRECISION NOT NULL,

    velocity_kmh DOUBLE PRECISION NOT NULL,

    miss_distance_km DOUBLE PRECISION NOT NULL,
    miss_distance_lunar DOUBLE PRECISION,
    miss_distance_au DOUBLE PRECISION,

    approach_date_full TEXT,
    approach_epoch_ms BIGINT,
    orbiting_body TEXT,

    is_hazardous BOOLEAN NOT NULL,
    is_sentry_object BOOLEAN,

    is_close BOOLEAN,

    source TEXT NOT NULL
        CHECK (source IN ('nasa', 'simulator')),

    version INTEGER NOT NULL DEFAULT 1,

    first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    PRIMARY KEY (asteroid_id, approach_date)
);


CREATE INDEX IF NOT EXISTS idx_asteroids_changed_at
ON asteroids (changed_at);

CREATE INDEX IF NOT EXISTS idx_asteroids_approach_date
ON asteroids (approach_date);


CREATE TABLE IF NOT EXISTS failed_records (

    id BIGSERIAL PRIMARY KEY,

    received_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    message_id TEXT,
    source TEXT,
    error_type TEXT NOT NULL,
    reason TEXT NOT NULL,
    raw_payload TEXT,

    attempts INTEGER NOT NULL DEFAULT 1
);


-- Support existing databases without deleting records

ALTER TABLE asteroids
    ADD COLUMN IF NOT EXISTS absolute_magnitude_h DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS miss_distance_lunar DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS miss_distance_au DOUBLE PRECISION,
    ADD COLUMN IF NOT EXISTS approach_date_full TEXT,
    ADD COLUMN IF NOT EXISTS approach_epoch_ms BIGINT,
    ADD COLUMN IF NOT EXISTS orbiting_body TEXT,
    ADD COLUMN IF NOT EXISTS is_sentry_object BOOLEAN;

ALTER TABLE asteroids
    ALTER COLUMN is_close DROP NOT NULL;