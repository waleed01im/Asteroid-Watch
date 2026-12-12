import os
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

    query = """
        INSERT INTO asteroids (
            asteroid_id,
            name,
            absolute_magnitude_h,
            diameter_min_km,
            diameter_max_km,
            velocity_kmh,
            miss_distance_km,
            miss_distance_lunar,
            miss_distance_au,
            approach_date,
            approach_date_full,
            approach_epoch_ms,
            orbiting_body,
            is_hazardous,
            is_sentry_object,
            source
        )
        VALUES (
            %(asteroid_id)s,
            %(name)s,
            %(absolute_magnitude_h)s,
            %(diameter_min_km)s,
            %(diameter_max_km)s,
            %(velocity_kmh)s,
            %(miss_distance_km)s,
            %(miss_distance_lunar)s,
            %(miss_distance_au)s,
            %(approach_date)s,
            %(approach_date_full)s,
            %(approach_epoch_ms)s,
            %(orbiting_body)s,
            %(is_hazardous)s,
            %(is_sentry_object)s,
            'nasa'
        )
        ON CONFLICT (asteroid_id, approach_date)
        DO UPDATE SET
            name = EXCLUDED.name,

            absolute_magnitude_h = COALESCE(
                EXCLUDED.absolute_magnitude_h,
                asteroids.absolute_magnitude_h
            ),

            diameter_min_km = EXCLUDED.diameter_min_km,
            diameter_max_km = EXCLUDED.diameter_max_km,
            velocity_kmh = EXCLUDED.velocity_kmh,
            miss_distance_km = EXCLUDED.miss_distance_km,

            miss_distance_lunar = COALESCE(
                EXCLUDED.miss_distance_lunar,
                asteroids.miss_distance_lunar
            ),

            miss_distance_au = COALESCE(
                EXCLUDED.miss_distance_au,
                asteroids.miss_distance_au
            ),

            approach_date_full = COALESCE(
                EXCLUDED.approach_date_full,
                asteroids.approach_date_full
            ),

            approach_epoch_ms = COALESCE(
                EXCLUDED.approach_epoch_ms,
                asteroids.approach_epoch_ms
            ),

            orbiting_body = COALESCE(
                EXCLUDED.orbiting_body,
                asteroids.orbiting_body
            ),

            is_hazardous = EXCLUDED.is_hazardous,

            is_sentry_object = COALESCE(
                EXCLUDED.is_sentry_object,
                asteroids.is_sentry_object
            ),

                        source = EXCLUDED.source,
            version = asteroids.version + 1,
            changed_at = now()
        WHERE ROW(
            asteroids.name,
            asteroids.absolute_magnitude_h,
            asteroids.diameter_min_km,
            asteroids.diameter_max_km,
            asteroids.velocity_kmh,
            asteroids.miss_distance_km,
            asteroids.miss_distance_lunar,
            asteroids.miss_distance_au,
            asteroids.approach_date_full,
            asteroids.approach_epoch_ms,
            asteroids.orbiting_body,
            asteroids.is_hazardous,
            asteroids.is_sentry_object,
            asteroids.source
        ) IS DISTINCT FROM ROW(
            EXCLUDED.name,
            COALESCE(EXCLUDED.absolute_magnitude_h, asteroids.absolute_magnitude_h),
            EXCLUDED.diameter_min_km,
            EXCLUDED.diameter_max_km,
            EXCLUDED.velocity_kmh,
            EXCLUDED.miss_distance_km,
            COALESCE(EXCLUDED.miss_distance_lunar, asteroids.miss_distance_lunar),
            COALESCE(EXCLUDED.miss_distance_au, asteroids.miss_distance_au),
            COALESCE(EXCLUDED.approach_date_full, asteroids.approach_date_full),
            COALESCE(EXCLUDED.approach_epoch_ms, asteroids.approach_epoch_ms),
            COALESCE(EXCLUDED.orbiting_body, asteroids.orbiting_body),
            EXCLUDED.is_hazardous,
            COALESCE(EXCLUDED.is_sentry_object, asteroids.is_sentry_object),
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
            print("PostgreSQL connected:", cursor.fetchone())


if __name__ == "__main__":
    test_connection()