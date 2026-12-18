import mockAsteroids from "./mock/aesteroids.json";

const USE_MOCK = false;

export async function fetchAsteroids() {
  if (USE_MOCK) {
    return { items: mockAsteroids, count: mockAsteroids.length };
  }
  const from = new Date(Date.now() - 365 * 24 * 60 * 60 * 1000)
  .toISOString()
  .slice(0, 10);
const res = await fetch(`/api/asteroids?from=${from}&limit=1000`);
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