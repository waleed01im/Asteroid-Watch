import httpx
from dotenv import load_dotenv
import os
import time
import asyncio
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
    async with httpx.AsyncClient(timeout=5.0) as client:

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



    result = []

    for date, records in data["near_earth_objects"].items():
        for asteroid in records:

            diameter = asteroid["estimated_diameter"]["kilometers"]
            approach = asteroid["close_approach_data"][0]
            velocity = approach["relative_velocity"]
            distance = approach["miss_distance"]

            result.append({
                "asteroid_id": asteroid["id"],
                "name": asteroid["name"],
                "diameter_min_km": diameter["estimated_diameter_min"],
                "diameter_max_km": diameter["estimated_diameter_max"],
                "velocity_kmh": velocity["kilometers_per_hour"],
                "miss_distance_km": distance["kilometers"],
                "approach_date": approach["close_approach_date"],
                "is_hazardous": asteroid["is_potentially_hazardous_asteroid"]
            })

    return result



async def main():
    asteroids = await fetch_asteroids(
        "2026-11-28",
        "2026-11-29"
    )
    if asteroids is None:
        print("Extraction failed")
        return
    print("Total asteroids:", len(asteroids))
    try:
        await asyncio.to_thread(
            publish_asteroids,
            asteroids
        )
    except Exception as e:
        print("Publishing failed:", type(e).__name__)


if __name__ == "__main__":
    asyncio.run(main())


