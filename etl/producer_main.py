import asyncio
import os
import httpx

from datetime import datetime, timedelta, timezone
from dotenv import load_dotenv
from publisher import publish_asteroids

load_dotenv()


async def fetch_asteroids(start_date, end_date):

    url = "https://api.nasa.gov/neo/rest/v1/feed"

    params = {
        "start_date": start_date,
        "end_date": end_date,
        "api_key": os.getenv("NASA_API_KEY")
    }

    max_attempts = 3

    async with httpx.AsyncClient(timeout=httpx.Timeout(12.0, connect=5.0)) as client:

        for attempt in range(1, max_attempts + 1):

            try:
                print(f"Attempt {attempt}/{max_attempts}")

                response = await client.get(
                    url,
                    params=params
                )

                response.raise_for_status()
                data = response.json()

                print("Request successful")
                break

            except httpx.TimeoutException:
                print("Request timed out")

            except httpx.ConnectError:
                print("Connection failed")

            except httpx.HTTPStatusError as e:

                status = e.response.status_code
                print("HTTP error:", status)

                if status not in [429, 500, 502, 503, 504]:
                    return None

            except httpx.RequestError:
                print("Request failed")

            except ValueError:
                print("Invalid JSON response")
                return None

            if attempt == max_attempts:
                print("All attempts failed")
                return None

            delay = 2 ** (attempt - 1)

            print(f"Retrying in {delay} seconds")
            await asyncio.sleep(delay)

    try:
        return extract_approaches(data)

    except (KeyError, TypeError, AttributeError):
        print("Unexpected NASA feed structure")
        return None


def extract_approaches(data):

    result = []

    for records in data["near_earth_objects"].values():

        for asteroid in records:

            for approach in asteroid["close_approach_data"]:

                # Only process Earth approaches
                if approach.get("orbiting_body") != "Earth":
                    continue

                diameter = asteroid["estimated_diameter"]["kilometers"]
                velocity = approach["relative_velocity"]
                distance = approach["miss_distance"]

                result.append({

                    # Identification
                    "asteroid_id": asteroid["id"],
                    "name": asteroid["name"],

                    # Physical characteristics
                    "diameter_min_km": diameter["estimated_diameter_min"],
                    "diameter_max_km": diameter["estimated_diameter_max"],

                    # Velocity
                    "velocity_kmh": velocity["kilometers_per_hour"],

                    # Distance
                    "miss_distance_km": distance["kilometers"],

                    # Approach information
                    "approach_date": approach["close_approach_date"],
                    "approach_epoch_ms": approach.get(
                        "epoch_date_close_approach"
                    ),

                    # Hazard classification
                    "is_hazardous": asteroid[
                        "is_potentially_hazardous_asteroid"
                    ]

                })

    return result


async def publish_once():

    start_date = datetime.now(timezone.utc).date()
    end_date = start_date + timedelta(days=6)

    print(
        f"Fetching asteroid approaches "
        f"from {start_date} to {end_date}"
    )

    asteroids = await fetch_asteroids(
        start_date.isoformat(),
        end_date.isoformat()
    )

    if asteroids is None:
        print("Extraction failed. Will retry on the next cycle.")
        return

    print(f"Total asteroids: {len(asteroids)}")

    if asteroids:

        try:
            await asyncio.to_thread(
                publish_asteroids,
                asteroids
            )

        except Exception as exc:
            print(
                f"Publishing failed ({type(exc).__name__}). "
                "Will retry on the next cycle."
            )


async def main():

    interval = int(
        os.getenv("PUBLISH_INTERVAL_SECONDS", "900")
    )

    if interval <= 0:
        raise ValueError(
            "PUBLISH_INTERVAL_SECONDS must be greater than zero"
        )

    while True:

        await publish_once()

        print(f"Next fetch in {interval} seconds")

        await asyncio.sleep(interval)


if __name__ == "__main__":
    asyncio.run(main())