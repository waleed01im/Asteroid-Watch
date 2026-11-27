# Asteroid Watch: ETL Pipeline

University (PAI bonus) project, graded on a live demo. Team: Waleed (2025-AI-53), Waris Akram (2025-AI-42).
Timeline: 1.5 months. Dev machine: Windows (PowerShell), 6 GB RAM, repo outside OneDrive.

## Goal
Fault-tolerant ETL: NASA NeoWs -> RabbitMQ -> workers -> PostgreSQL -> FastAPI/WebSocket -> React dashboard.
Second dashboard: Grafana (pipeline + Docker health). Free/open-source only. One `docker compose up` starts everything.
Honest scope: workers never stop; RabbitMQ and Postgres are single instances (recover after restart, not HA).
Say "updates reach the dashboard within about 1 second", not "instantly".

## Stack (locked, no EDA component)
Python + FastAPI, RabbitMQ (pika), PostgreSQL (Docker container, not Supabase), React (Vite, JavaScript) + Chart.js,
Three.js (3D Earth view, later), Prometheus + cAdvisor + Grafana, Docker Compose.

## Ownership
- Waris: etl/ (extract, validate, transform, load; producer and worker entry points), contracts/schema.sql review,
  simulator (built after the real path works).
- Waleed: api/, frontend/, docker-compose.yml, monitoring/.
- contracts/ changes need both to agree and go in the same commit as the code.

## Repo layout
api/            FastAPI (app/, tests/, requirements.txt)
etl/            app/{common,extract,validate,transform,load}, producer_main.py, worker_main.py, tests/, requirements.txt
frontend/       Vite + React (package.json + package-lock.json)
contracts/      schema.sql, message.md, websocket.md, examples/ (message.json, asteroid.json)
monitoring/     prometheus/, grafana/
docs/adr/       decision records
Root: CLAUDE.md, README.md, docker-compose.yml, .env.example, .gitignore, .gitattributes, requirements-dev.txt

## Data flow and contracts
NASA -> producer -> RabbitMQ message (contracts/message.md) -> worker validate + transform -> Postgres
(contracts/schema.sql) -> API REST + WebSocket (contracts/websocket.md) -> browser.
contracts/ holds only what crosses a boundary. Sample payloads live in contracts/examples/ (illustrative numbers;
NASA field names still [ASSUMED]: Waris to verify against a real response, and make sure no api_key leaks into a saved file).
- Queue: asteroids.jobs (durable; DLX asteroids.dlx -> dead-letter queue asteroids.failed), persistent messages,
  publisher confirms, declared from ONE shared function in etl/app/common/. Message = one asteroid per approach date,
  raw NASA record, producer does not validate.
- Tables: asteroids (key neo_id + approach_date; version, changed_at, first_seen_at), failed_records
  (raw_payload is TEXT, not JSONB, so any broken body can be stored). schema.sql runs only when the Postgres volume
  is first created; re-apply with `docker compose down -v` (wipes data).
- API: REST under /api (/api/asteroids, /api/status, /api/health), WebSocket /api/ws. /api/health is liveness only
  (not tied to the DB, so autoheal does not restart the API for a DB outage). KPIs computed in the frontend for now.
- Client rules: rows keyed by neo_id + approach_date; ignore incoming rows with version <= stored; on (re)connect open
  the WebSocket first, buffer, fetch the list, then apply the buffer; reconnect with backoff (1s ... max 10s).

## ETL rules
- Stage order: extract -> validate -> transform -> load.
- Runtime stays separate: one producer container, 2+ worker containers from the same image, different commands.
- The producer imports only extract/ and common/ (never validate/), so bad records reach the worker and the
  dead-letter demo works.
- Worker: prefetch 1; order is upsert -> commit -> ack. Bad data -> failed_records + reject(requeue=False).
  Transient failure (DB down) -> do not ack, requeue, retry. If writing failed_records fails, treat as transient.
- Transform: units km, km/h, UTC dates, hazard flag from NASA, is_close from an env limit
  (suggested ~7,500,000 km; Waris decides). Upsert bumps version/changed_at only on a real change.
- Producer: fetch today..today+7 every FETCH_INTERVAL_SECONDS; NASA timeout/5xx/429 -> exponential backoff, skip the
  cycle, never crash. Simulator publishes THROUGH RabbitMQ (never straight into the DB), optional BAD_RECORD_RATE.
- failed_records.error_type: invalid_json, missing_field, bad_type, out_of_range, no_matching_approach, unknown.

## Decisions
- ADR-001: API polls Postgres about every 1s and pushes new rows over WebSocket (no LISTEN/NOTIFY).
  Each poll re-reads the last ~5s; the client dedupes by row identity and version.
- ADR-002: the contract above. Ack only after commit.
- ADR-003: autoheal container restarts unhealthy containers (restart policy alone only covers exits).
- DB table viewer: DBeaver / VS Code extension (adminer in dev only).
- Frontend: mock JSON (from contracts/examples/asteroid.json) behind src/api.js first, then real REST + WebSocket.
  Space theme. Centerpiece is a 3D Earth with asteroids: separate lazy-loaded component, error boundary, 2D radar
  fallback, time-boxed ~5 days, starts only after the week-1 skeleton works. Log-scale distance ("not to scale"),
  illustrative angle from neo_id. Short chart animation; new rows highlighted with a CSS fade.
- React is served as a static build on nginx; mem_limit on every service.

## Dev environment
- Python 3.14.6 locally (verify package wheels; if one fails, use 3.13/3.12 and match the Dockerfile).
- One root .venv for local dev. api/ and etl/ each have their own hand-written requirements.txt
  (direct dependencies only, pinned), which is the source for the Docker image. Never `pip freeze` from the shared venv.
  uvicorn is written as uvicorn[standard]==x.y.z. Shared libraries use the same pinned version in both files.
- Root requirements-dev.txt = `-r api/requirements.txt`, `-r etl/requirements.txt` + pytest, pytest-asyncio, httpx, ruff.
  Fresh clone: `python -m venv .venv`, `.venv\Scripts\Activate.ps1`, `pip install -r requirements-dev.txt`.
- Node 24 (local v24.7.0); Docker frontend build uses node:24-alpine. Fresh clone: `npm ci` in frontend/.
  Commit package.json + package-lock.json, never node_modules.
- Frontend libraries: react, chart.js, react-chartjs-2, eslint; date-fns optional; no router, state, table
  or WebSocket library (WebSocket reconnect with backoff is hand-written).
  3D (later): three, @react-three/fiber, @react-three/drei, local Earth texture; no physics/post-processing.

## Conventions
- Secrets only in .env (git-ignored; .env.example is committed). NASA key only in etl/ (producer). Never VITE_ for secrets.
- Containers talk by service name (postgres, rabbitmq), not localhost.
- .gitattributes: `* text=auto eol=lf`.
- PowerShell: do not create requirements files with `>` (UTF-16); use Set-Content -Encoding ascii.

## Demo drills
1. Worker crash: `docker kill <worker>` with PROCESS_DELAY_MS so jobs are in flight; job is redelivered, no duplicate rows.
2. Postgres down ~30s: queue grows, no loss, resumes on restart.
3. Bad record: lands in failed_records and the dead-letter queue, good records continue.
4. Bad NASA key: backoff retries, producer stays alive.
5. Optional: docker pause a worker -> autoheal restarts it.
Do not demo RabbitMQ going down. Rehearse 3 times on the demo machine, with a backup recording.

## Status
Done: repo structure, root .venv, api + etl + dev installs, Vite React app, first push, Waris invited.
Next: contracts reviewed by Waris, compose (postgres + rabbitmq), frontend mock + api.js, then the end-to-end skeleton.

## Working rules (for Claude)
- Interview before designing; tag claims [GIVEN] / [INFERRED] / [ASSUMED].
- 2-3 options per major decision; ADR format; "Why this might be wrong"; one-way vs two-way doors.
- Waleed writes the code himself: Claude explains what to add and where. Step by step, concise, Roman Urdu + English.

## Open Questions
- is_close limit (Waris); source of active_workers/queue_depth (RabbitMQ management API vs worker heartbeat table).
- Waris to verify NASA field names against a real response.
- docker kill restart test; does cAdvisor give per-container data on Docker Desktop (week-1 tests).
- Grafana metrics list.