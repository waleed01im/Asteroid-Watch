import asyncio
from datetime import datetime, timedelta, timezone

from producer_main import fetch_asteroids
from publisher import publish_asteroids

DAYS = 30


async def main():
    today = datetime.now(timezone.utc).date()
    start = today - timedelta(days=DAYS)

    while start < today:
        end = min(start + timedelta(days=6), today - timedelta(days=1))
        print(f"Backfill {start} to {end}")

        asteroids = await fetch_asteroids(start.isoformat(), end.isoformat())

        if asteroids is None:
            print("If this part fails, try again later.")
        elif asteroids:
            publish_asteroids(asteroids)

        start = end + timedelta(days=1)
        await asyncio.sleep(2)


asyncio.run(main())