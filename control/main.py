import json
import os
import pika
from datetime import datetime, timezone
import docker
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="AsteroidWatch Demo Control")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],   
    allow_methods=["*"],
    allow_headers=["*"],
)

client = docker.from_env()


def get_container(name: str):
    try:
        return client.containers.get(name)
    except docker.errors.NotFound:
        raise HTTPException(status_code=404, detail=f"container {name} not found")


def worker_name(n: int) -> str:
    return f"asteroidwatch-worker-{n}"

def _publish(bodies: list[bytes]):
    conn = pika.BlockingConnection(pika.ConnectionParameters(
        host=os.getenv("RABBITMQ_HOST", "rabbitmq"),
        port=int(os.getenv("RABBITMQ_PORT", "5672")),
        credentials=pika.PlainCredentials(
            os.getenv("RABBITMQ_USER", "guest"),
            os.getenv("RABBITMQ_PASSWORD", "guest"),
        ),
    ))
    try:
        ch = conn.channel()
        for body in bodies:
            ch.basic_publish(
                exchange="",
                routing_key="asteroid_jobs",
                body=body,
                properties=pika.BasicProperties(delivery_mode=2),
            )
    finally:
        conn.close()


@app.get("/demo/health")
def health():
    return {"ok": True}


@app.post("/demo/worker/{n}/crash")
def crash_worker(n: int):
    c = get_container(worker_name(n))
    try:
        c.exec_run(["sh", "-c", "kill -9 1"])
    except Exception:
        pass
    return {"ok": True, "action": "crash", "worker": n, "note": "restart policy will revive"}


@app.post("/demo/worker/{n}/pause")
def pause_worker(n: int):
    c = get_container(worker_name(n))
    c.pause()   # healthcheck fail -> unhealthy -> autoheal restart
    return {"ok": True, "action": "pause", "worker": n}


@app.post("/demo/worker/{n}/stop")
def stop_worker(n: int):
    c = get_container(worker_name(n))
    c.stop(timeout=5)   # manual stop: stays down until Start
    return {"ok": True, "action": "stop", "worker": n}


@app.post("/demo/worker/{n}/start")
def start_worker(n: int):
    c = get_container(worker_name(n))
    try:
        c.start()
    except docker.errors.APIError as e:
        if "already started" not in str(e).lower():
            raise HTTPException(status_code=400, detail=str(e))
    return {"ok": True, "action": "start", "worker": n}


@app.post("/demo/db/stop")
def stop_db():
    c = get_container("asteroid-postgres")
    c.stop(timeout=5)
    return {"ok": True, "action": "stop", "container": "asteroid-postgres"}


@app.post("/demo/db/start")
def start_db():
    c = get_container("asteroid-postgres")
    try:
        c.start()
    except docker.errors.APIError as e:
        if "already started" not in str(e).lower():
            raise HTTPException(status_code=400, detail=str(e))
    return {"ok": True, "action": "start", "container": "asteroid-postgres"}


@app.post("/demo/burst")
def burst(count: int = 8):
    now = datetime.now(timezone.utc)
    today = now.date().isoformat()
    msgs = []
    for i in range(count):
        m = {
            "asteroid_id": f"burst-{int(now.timestamp())}-{i}",
            "name": f"BURST-{i} (test)",
            "diameter_min_km": 0.1,
            "diameter_max_km": 0.25,
            "velocity_kmh": 45000.0 + i * 1000,
            "miss_distance_km": 5_000_000.0 + i * 100_000,
            "approach_date": today,
            "is_hazardous": (i % 4 == 0),
        }
        msgs.append(json.dumps(m).encode())
    _publish(msgs)
    return {"ok": True, "action": "burst", "count": count}


@app.post("/demo/bad")
def bad():
    # 1 invalid JSON + 1 missing required field
    bodies = [
        b'{"asteroid_id": "bad-1", "name": "broken"',
        json.dumps({"asteroid_id": "bad-2"}).encode(),
    ]
    _publish(bodies)
    return {"ok": True, "action": "bad", "count": len(bodies)}