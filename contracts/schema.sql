CREATE TABLE IF NOT EXISTS asteroids (

    -- Identification
    asteroid_id TEXT NOT NULL,
    approach_date DATE NOT NULL,
    name TEXT NOT NULL,

    -- Physical characteristics
    diameter_min_km DOUBLE PRECISION NOT NULL,
    diameter_max_km DOUBLE PRECISION NOT NULL,

    -- Velocity and distance
    velocity_kmh DOUBLE PRECISION NOT NULL,
    miss_distance_km DOUBLE PRECISION NOT NULL,

    -- Approach information
    approach_epoch_ms BIGINT,

    -- Classification
    is_hazardous BOOLEAN NOT NULL,
    is_close BOOLEAN,

    -- Data source
    source TEXT NOT NULL
        CHECK (source IN ('nasa', 'simulator')),

    -- Record versioning
    version INTEGER NOT NULL DEFAULT 1,

    -- Timestamps
    first_seen_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    changed_at TIMESTAMPTZ NOT NULL DEFAULT now(),

    -- Composite primary key
    PRIMARY KEY (asteroid_id, approach_date)
);


-- Index for WebSocket change detection
CREATE INDEX IF NOT EXISTS idx_asteroids_changed_at
ON asteroids (changed_at);


-- Index for date-based filtering
CREATE INDEX IF NOT EXISTS idx_asteroids_approach_date
ON asteroids (approach_date);


-- Store invalid and failed records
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