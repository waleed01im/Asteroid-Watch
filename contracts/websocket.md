# API contract (API -> frontend): REST + WebSocket

All paths sit under `/api` so the frontend needs one origin (Vite dev proxy now, nginx proxy in Docker). [ASSUMED]
This is the planned API contract, not an implemented endpoint list. The worker maps incoming `asteroid_id` to stored/API `asteroid_id`; the frontend continues to use `asteroid_id`. See `message.md` for the broker format.

Dates are `YYYY-MM-DD`, timestamps ISO-8601 UTC, numbers are real numbers (not strings).

## Asteroid object (same fields as the `asteroids` table)
`asteroid_id, approach_date, name, diameter_min_km, diameter_max_km, velocity_kmh, miss_distance_km,
is_hazardous, is_close, source, version, first_seen_at, changed_at`
Row identity = `(asteroid_id, approach_date)`. `version` only says how fresh it is.

## REST
| Endpoint | Purpose | Response |
|---|---|---|
| `GET /api/health` | Liveness only: 200 if the process is alive. NOT tied to the DB (restarting the API does not fix a down DB, so autoheal must not react to it) | `{"status":"ok"}` |
| `GET /api/asteroids` | List. Query: `hazardous` (bool), `from`, `to` (on approach_date; default today..today+7), `sort` (`date`\|`diameter`\|`distance`, default `date`), `order` (`asc`\|`desc`), `limit` (default 500, max 1000) | `{"items":[Asteroid], "count":n}` |
| `GET /api/status` | Status strip | `{"last_update": ts or null, "db":"up"\|"down", "active_workers": int or null, "queue_depth": int or null}` |

Errors: invalid query -> 400 `{"detail": "..."}`; DB down -> 503 `{"detail":"database unavailable"}`.
On 503 the frontend keeps the old data on screen and shows a banner.
KPIs and the 7-day bar chart are computed in the frontend from the list for now (no `/stats` endpoint).
OPEN: source of `active_workers` and `queue_depth` (RabbitMQ management HTTP API vs a worker heartbeat table). Nullable until decided.

## WebSocket `/api/ws` (server -> client only)
```json
{"type":"upsert","asteroid":{ ...Asteroid object... }}
{"type":"status","last_update":"...","db":"up","active_workers":2,"queue_depth":0}
```
- `upsert` is sent for rows with `changed_at` newer than the last poll (each poll re-reads the last ~5s, so repeats are possible).
- `status` is sent every ~5s and on change.

## Client rules
1. Keep rows in a map keyed by `asteroid_id + approach_date`. Ignore an incoming row if its `version` is <= the stored one.
2. On every (re)connect: open the WebSocket FIRST, buffer its messages, then fetch `/api/asteroids`,
   then apply the buffered messages. This closes the gap between the fetch and the connection.
3. Reconnect with backoff (1s, 2s, 4s ... max 10s) and repeat rule 2 after each reconnect.
4. Highlight a row only when it is new or its `version` increased.
Example payloads: `contracts/examples/asteroid.json`
