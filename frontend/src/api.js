import mockAsteroids from "./mock/aesteroids.json";

const USE_MOCK = true;

export async function fetchAsteroids() {
  if (USE_MOCK) {
    return { items: mockAsteroids, count: mockAsteroids.length };
  }
  const res = await fetch("/api/asteroids");
  if (!res.ok) throw new Error("fetchAsteroids failed (" + res.status + ")");
  return await res.json();
}

export async function fetchStatus() {
  if (USE_MOCK) {
    return {
      last_update: new Date().toISOString(),
      db: "up",
      active_workers: null,
      queue_depth: null,
    };
  }
  const res = await fetch("/api/status");
  if (!res.ok) throw new Error("fetchStatus failed (" + res.status + ")");
  return await res.json();
}