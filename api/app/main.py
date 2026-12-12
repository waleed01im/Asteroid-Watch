import logging
import os
from datetime import date, datetime, timedelta, timezone
from typing import Annotated

import httpx
import psycopg
from fastapi import FastAPI, HTTPException, Query
from psycopg.rows import dict_row

from etl.database import get_connection

app = FastAPI(title="Asteroid Watch API")
logger = logging.getLogger("uvicorn.error")


def read_queue_status() -> tuple[int | None, int | None]:
    user = os.getenv("RABBITMQ_STATUS_USER")
    password = os.getenv("RABBITMQ_STATUS_PASSWORD")

    if not user or not password:
        logger.warning(
            "RabbitMQ status: RABBITMQ_USER or RABBITMQ_PASSWORD is missing"
        )
        return None, None

    base_url = os.getenv(
        "RABBITMQ_MANAGEMENT_URL", "http://127.0.0.1:15672"
    ).rstrip("/")

    try:
        response = httpx.get(
            f"{base_url}/api/queues/%2F/asteroid_jobs",
            auth=(user, password),
            timeout=2.0,
        )
        response.raise_for_status()
        queue = response.json()
    except httpx.HTTPStatusError as exc:
        logger.warning("RabbitMQ status: HTTP %s", exc.response.status_code)
        return None, None
    except (httpx.RequestError, httpx.InvalidURL) as exc:
        logger.warning("RabbitMQ status: %s", type(exc).__name__)
        return None, None
    except ValueError:
        logger.warning("RabbitMQ status: response was not valid JSON")
        return None, None

    if not isinstance(queue, dict):
        logger.warning("RabbitMQ status: expected a JSON object")
        return None, None

    active_workers = queue.get("consumers")
    queue_depth = queue.get("messages_ready")

    if active_workers is None or queue_depth is None:
        logger.warning(
            "RabbitMQ status: queue metrics missing "
            "(consumers present: %s, messages_ready present: %s)",
            active_workers is not None,
            queue_depth is not None,
        )

    return active_workers, queue_depth


@app.get("/api/asteroids")
def list_asteroids(
    from_date: Annotated[date | None, Query(alias="from")] = None,
    to_date: Annotated[date | None, Query(alias="to")] = None,
    hazardous: bool | None = None,
    limit: Annotated[int, Query(ge=1, le=1000)] = 500,
):
    today = datetime.now(timezone.utc).date()
    start = from_date if from_date is not None else today
    end = to_date if to_date is not None else today + timedelta(days=7)

    if start > end:
        raise HTTPException(
            status_code=400,
            detail="The 'from' date must be on or before the 'to' date.",
        )

    query = """
        SELECT asteroid_id, approach_date, name,
               diameter_min_km, diameter_max_km, velocity_kmh,
               miss_distance_km, is_hazardous, is_close,
               source, version, first_seen_at, changed_at
        FROM asteroids
        WHERE approach_date BETWEEN %s AND %s
    """
    params = [start, end]

    if hazardous is not None:
        query += " AND is_hazardous = %s"
        params.append(hazardous)

    query += " ORDER BY approach_date, asteroid_id LIMIT %s"
    params.append(limit)

    try:
        with get_connection() as connection:
            with connection.cursor(row_factory=dict_row) as cursor:
                cursor.execute(query, params)
                items = cursor.fetchall()
    except psycopg.OperationalError as exc:
        raise HTTPException(
            status_code=503, detail="database unavailable"
        ) from exc

    return {"items": items, "count": len(items)}


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.get("/api/status")
def pipeline_status():
    last_update = None

    try:
        with get_connection() as connection:
            with connection.cursor() as cursor:
                cursor.execute("SELECT MAX(changed_at) FROM asteroids")
                last_update = cursor.fetchone()[0]
        db_status = "up"
    except psycopg.OperationalError:
        db_status = "down"

    active_workers, queue_depth = read_queue_status()

    return {
        "last_update": last_update,
        "db": db_status,
        "active_workers": active_workers,
        "queue_depth": queue_depth,
    }