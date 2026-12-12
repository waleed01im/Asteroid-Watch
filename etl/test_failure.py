import os
import pika
import threading
import json

from dotenv import load_dotenv
from publisher import setup_queues

load_dotenv()

connection = pika.Connection(
    pika.ConnectionParameters(
        host=os.getenv("RABBITMQ_HOST", "127.0.0.1"),
        port=int(os.getenv("RABBITMQ_PORT", "5672"))
    )
)
invalid_asteroid = {
    "asteroid_id": "TEST002",
    "name": "Invalid Test Asteroid",
    "diameter_min_km": 0.5,
    "diameter_max_km": 0.2,
    "velocity_kmh": -5000,
    "miss_distance_km": 450000,
    "approach_date": "2026-12-10",
    "is_hazardous": False
}

try:
    channel = connection.channel()

    setup_queues(channel)

    confirmation = threading.Event()
    result = []

    def on_confirmation(frame):
        result.append(isinstance(frame.method, pika.spec.Basic.Ack))
        confirmation.set()

    channel.confirm_delivery(on_confirmation)

    channel.basic_publish(
        exchange="",
        routing_key="asteroid_jobs",
        body=json.dumps(invalid_asteroid).encode("utf-8"),
        properties=pika.BasicProperties(
            delivery_mode=2,
            content_type="application/json",
            message_id="test-invalid-data-002"
        )
    )

    if not confirmation.wait(timeout=10) or not result[0]:
        raise RuntimeError("Publishing was not confirmed")

    print("Invalid JSON message published")

finally:
    connection.close()