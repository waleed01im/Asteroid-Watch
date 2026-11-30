import pika
import json
import os
import threading

from dotenv import load_dotenv

load_dotenv()

MAIN_QUEUE = "asteroid_jobs"
DEAD_QUEUE = "asteroid_failed"


def setup_queues(channel):

    channel.queue_declare(
        queue=DEAD_QUEUE,
        durable=True
    )

    channel.queue_declare(
        queue=MAIN_QUEUE,
        durable=True,
        arguments={
            "x-dead-letter-exchange": "",
            "x-dead-letter-routing-key": DEAD_QUEUE
        }
    )

def publish_asteroids(asteroids):

    connection = pika.Connection(
        pika.ConnectionParameters(
            host=os.getenv("RABBITMQ_HOST", "localhost")
        )
    )

    published = 0
    confirmation = threading.Event()
    confirmed = False

    def on_confirmation(frame):
        nonlocal confirmed

        confirmed = isinstance(
            frame.method,
            pika.spec.Basic.Ack
        )

        confirmation.set()

    try:
        channel = connection.channel()

        setup_queues(channel)

        channel.confirm_delivery(on_confirmation)

        for asteroid in asteroids:

            confirmation.clear()
            confirmed = False

            channel.basic_publish(
                exchange="",
                routing_key=MAIN_QUEUE,
                body=json.dumps(asteroid).encode("utf-8"),
                properties=pika.BasicProperties(
                    delivery_mode=2,
                    content_type="application/json"
                )
            )

            if not confirmation.wait(timeout=10):
                raise TimeoutError("Confirmation timed out")

            if not confirmed:
                raise RuntimeError("Message was not confirmed")

            published += 1

        print(f"Published {published} asteroid records")

        return published

    finally:
        connection.close()