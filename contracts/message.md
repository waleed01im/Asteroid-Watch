# RabbitMQ message contract (producer -> worker)

## Broker objects

| Object | Name | Settings |
|---|---|---|
| Main queue | `asteroid_jobs` | durable; `x-dead-letter-exchange=""`, `x-dead-letter-routing-key=asteroid_failed` |
| Exchange / dead-letter exchange | Default exchange (`""`) | Built-in direct exchange; no custom exchange or binding needed |
| Dead-letter queue | `asteroid_failed` | durable |

Publish to the default exchange with routing key `asteroid_jobs`, `delivery_mode=2`, `content_type=application/json`, and publisher confirmations enabled. The current shared queue declaration is `setup_queues(channel)` in `etl/publisher.py`; the future worker must use the same declarations.

## Message body (UTF-8 JSON)

One message contains one flattened asteroid/approach record. There is no outer envelope or nested `record` field in the current implementation.

| Field | JSON type | Notes |
|---|---|---|
| `asteroid_id` | string | NASA asteroid ID; maps to database `asteroid_id` |
| `name` | string | Asteroid name |
| `diameter_min_km` | number | Estimated minimum diameter in km |
| `diameter_max_km` | number | Estimated maximum diameter in km |
| `velocity_kmh` | string or number | Worker converts to a finite number |
| `miss_distance_km` | string or number | Worker converts to a finite number |
| `approach_date` | string | YYYY-MM-DD |
| `is_hazardous` | boolean | NASA potentially hazardous flag |

Example: `contracts/examples/message.json`.

## Producer (current implementation)

- Fetches NASA NeoWs data using asynchronous HTTPX and caller-supplied dates.
- Makes at most three HTTP attempts with exponential backoff (1s, 2s), retrying network errors and selected HTTP statuses (429, 500, 502, 503, 504).
- Returns `None` on handled extraction failure; an empty list means successful extraction with no records.
- Flattens NASA data and currently selects `close_approach_data[0]`. Matching the approach to the feed date and handling missing nested fields remain open improvements.
- Uses `asyncio.to_thread()` to invoke the synchronous Pika publisher. Publishes one persistent JSON message at a time and waits for confirmation before continuing.
- A publish confirmation timeout leaves delivery uncertain; retries can produce duplicates. Unroutable-message handling and publishing retries are not yet implemented.
- Dynamic dates, periodic scheduling, Retry-After handling and structured logging are planned, not implemented.

## Worker (planned)

- Use prefetch 1 and manual acknowledgements. Validate the flat message and normalize numerical strings to finite numbers; reject missing/invalid fields and invalid ranges.
- Map `asteroid_id` to `asteroid_id`; infer `source=nasa` for the current producer. Compute `is_close` using a configurable threshold agreed with the team (not yet specified).
- Use `(asteroid_id, approach_date)` as the database identity. Upsert -> commit -> ACK. Preserve `first_seen_at`; increment `version` and update `changed_at` only for meaningful changes to stored asteroid data.
- For permanently invalid data: write a failed record with the raw received body, commit, then reject without requeue so RabbitMQ routes it to `asteroid_failed`.
- For transient failures (including failure to write a failed record): do not ACK; use bounded retry/backoff and requeue or reconnect as appropriate. Avoid tight requeue loops.
- Derive `message_id` for failed-record logging as `asteroid_id:approach_date` when both fields are available; otherwise leave it null. The current wire format does not include `message_id`, `schema_version`, `source` or `fetched_at`.

## Failed record error types (planned)

`invalid_json`, `missing_field`, `bad_type`, `out_of_range`, `no_matching_approach`, `unknown`.

`no_matching_approach` is reserved for future extraction/validation improvements; the flat message cannot independently verify the original NASA approach array.

## Simulator (planned)

Simulator support is not implemented. An explicit source discriminator must be agreed and added to the message contract before simulator messages can be distinguished from NASA messages. The simulator must publish through RabbitMQ, not directly into PostgreSQL.
