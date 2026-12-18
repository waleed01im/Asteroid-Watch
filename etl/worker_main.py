import pika
import os
import json
import time

import socket                        
import threading
import psycopg

from dotenv import load_dotenv
from pydantic import ValidationError

from models import AsteroidModel
from database import save_asteroid, save_failed_record
from publisher import setup_queues

from prometheus_client import (
    start_http_server,
    Counter,
    Gauge,
)

load_dotenv()

MAIN_QUEUE = "asteroid_jobs"
MAX_ATTEMPTS = 3

stop_event = threading.Event()

# --- Worker identity + Prometheus metrics ---
WORKER_ID = os.getenv("WORKER_NAME") or os.getenv("HOSTNAME") or socket.gethostname()

WORKER_ALIVE = Gauge(
    "worker_alive",
    "1 while worker is alive",
    ["worker"],
)
BATCHES_PROCESSED = Counter(
    "worker_batches_processed_total",
    "Messages processed",
)
BATCHES_FAILED = Counter(
    "worker_batches_failed_total",
    "Messages failed",
)


def save_with_retry(operation, *args):

    for attempt in range(1, MAX_ATTEMPTS + 1):

        try:
            operation(*args)
            return

        except psycopg.OperationalError as e:

            print(f"Database attempt {attempt} failed:", e)

            if attempt == MAX_ATTEMPTS:
                raise

            delay = 2 ** (attempt - 1)

            print(f"Retrying in {delay} seconds")

            time.sleep(delay)


def on_message(channel, method, properties, body):
    print(
        f"Worker {os.getpid()} received message. "
        f"Redelivered: {method.redelivered}",
        flush=True
    )

    try:

        # Decode JSON
        data = json.loads(body)

        # Validate data
        asteroid = AsteroidModel.model_validate(data)

    except (
        json.JSONDecodeError,
        UnicodeDecodeError,
        ValidationError
    ) as e:

        print("Invalid message:", e)

        try:

            save_with_retry(
                save_failed_record,
                properties.message_id,
                type(e).__name__,
                str(e).replace("\x00", "\\x00"),
                body.decode(
                    "utf-8", errors="replace"
                ).replace("\x00", "\\x00")
            )

            channel.basic_nack(
                delivery_tag=method.delivery_tag,
                requeue=False
            )

            BATCHES_FAILED.inc()          # NEW
            print("Message sent to dead-letter queue")

        except Exception as error:

            print("Failed to store error:", error)
            stop_event.set()

        return

    try:

        # Save validated asteroid
        save_with_retry(save_asteroid, asteroid)

        # Acknowledge after successful commit
        channel.basic_ack(
            delivery_tag=method.delivery_tag
        )

        BATCHES_PROCESSED.inc()           # NEW
        print(f"Saved and acknowledged: {asteroid.name}")

    except Exception as e:

        print("Processing failed:", e)

        # Stop worker without acknowledging the message
        stop_event.set()


def main():

    stop_event.clear()

    connection = pika.BlockingConnection(
        pika.ConnectionParameters(
            host=os.getenv("RABBITMQ_HOST", "127.0.0.1"),
            port=int(os.getenv("RABBITMQ_PORT", "5672"))
        )
    )

    try:

        channel = connection.channel()

        setup_queues(channel)

        channel.basic_qos(prefetch_count=1)

        channel.basic_consume(
            queue=MAIN_QUEUE,
            on_message_callback=on_message,
            auto_ack=False
        )

        print("Worker connected successfully")
        print("Waiting for asteroid messages...")

        while connection.is_open and not stop_event.is_set():

            connection.process_data_events(time_limit=1)

    except KeyboardInterrupt:

        print("Stopping worker...")

    finally:

        if connection.is_open:
            connection.close()

        print("Worker connection closed")


if __name__ == "__main__":
    start_http_server(8001, addr="0.0.0.0")
    WORKER_ALIVE.labels(worker=WORKER_ID).set(1)      
    main()