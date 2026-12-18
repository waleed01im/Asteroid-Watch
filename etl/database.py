import os
import math
import psycopg

from dotenv import load_dotenv

load_dotenv()


def get_connection():

    return psycopg.connect(
        host=os.getenv("POSTGRES_HOST", "127.0.0.1"),
        port=int(os.getenv("POSTGRES_PORT", "5432")),
        dbname=os.environ["POSTGRES_DB"],
        user=os.environ["POSTGRES_USER"],
        password=os.environ["POSTGRES_PASSWORD"],
        connect_timeout=5
    )


def save_asteroid(asteroid):

    data = asteroid.model_dump()

    # Get configurable distance threshold
    close_distance_km = float(
        os.getenv("CLOSE_DISTANCE_KM", "10000000")
    )

    if not math.isfinite(close_distance_km) or close_distance_km <= 0:
        raise ValueError(
            "CLOSE_DISTANCE_KM must be a positive finite number"
        )

    # Calculate proximity classification
    data["is_close"] = (
        data["miss_distance_km"] < close_distance_km
    )

    query = """
        INSERT INTO asteroids (
            asteroid_id,
            name,
            diameter_min_km,
            diameter_max_km,
            velocity_kmh,
            miss_distance_km,
            approach_date,
            approach_epoch_ms,
            is_hazardous,
            is_close,
            source
        )
        VALUES (
            %(asteroid_id)s,
            %(name)s,
            %(diameter_min_km)s,
            %(diameter_max_km)s,
            %(velocity_kmh)s,
            %(miss_distance_km)s,
            %(approach_date)s,
            %(approach_epoch_ms)s,
            %(is_hazardous)s,
            %(is_close)s,
            'nasa'
        )

        ON CONFLICT (asteroid_id, approach_date)

        DO UPDATE SET

            name = EXCLUDED.name,

            diameter_min_km = EXCLUDED.diameter_min_km,
            diameter_max_km = EXCLUDED.diameter_max_km,

            velocity_kmh = EXCLUDED.velocity_kmh,

            miss_distance_km = EXCLUDED.miss_distance_km,

            approach_epoch_ms = COALESCE(
                EXCLUDED.approach_epoch_ms,
                asteroids.approach_epoch_ms
            ),

            is_hazardous = EXCLUDED.is_hazardous,

            is_close = EXCLUDED.is_close,

            source = EXCLUDED.source,

            version = asteroids.version + 1,

            changed_at = now()

        WHERE ROW(
            asteroids.name,
            asteroids.diameter_min_km,
            asteroids.diameter_max_km,
            asteroids.velocity_kmh,
            asteroids.miss_distance_km,
            asteroids.approach_epoch_ms,
            asteroids.is_hazardous,
            asteroids.is_close,
            asteroids.source
        )

        IS DISTINCT FROM ROW(
            EXCLUDED.name,
            EXCLUDED.diameter_min_km,
            EXCLUDED.diameter_max_km,
            EXCLUDED.velocity_kmh,
            EXCLUDED.miss_distance_km,

            COALESCE(
                EXCLUDED.approach_epoch_ms,
                asteroids.approach_epoch_ms
            ),

            EXCLUDED.is_hazardous,
            EXCLUDED.is_close,
            EXCLUDED.source
        );
    """

    with get_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute(query, data)


def save_failed_record(
    message_id,
    error_type,
    reason,
    raw_payload
):

    query = """
        INSERT INTO failed_records (
            message_id,
            source,
            error_type,
            reason,
            raw_payload
        )
        VALUES (%s, %s, %s, %s, %s);
    """

    with get_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute(
                query,
                (
                    message_id,
                    "nasa",
                    error_type,
                    reason,
                    raw_payload
                )
            )


def test_connection():

    with get_connection() as connection:

        with connection.cursor() as cursor:

            cursor.execute("SELECT 1")

            print(
                "PostgreSQL connected:",
                cursor.fetchone()
            )


if __name__ == "__main__":
    test_connection()