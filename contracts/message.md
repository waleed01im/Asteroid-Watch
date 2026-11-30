# RabbitMQ message contract (producer -> worker)

## Broker objects (declared identically by producer AND worker)
| Object | Name | Settings |
|---|---|---|
| Queue | `asteroids.jobs` | durable; args: `x-dead-letter-exchange=asteroids.dlx`, `x-dead-letter-routing-key=asteroids.failed` |
| Dead-letter exchange | `asteroids.dlx` | direct, durable |
| Dead-letter queue | `asteroids.failed` | durable, bound to `asteroids.dlx` with key `asteroids.failed` |

Publish through the default exchange with routing key `asteroids.jobs`, `delivery_mode=2` (persistent),
`content_type=application/json`, publisher confirms ON.
Declare everything from ONE shared function in `etl/app/common/` (re-declaring a queue with different arguments
fails with PRECONDITION_FAILED, and changing them later means deleting the queue).

## Message body (JSON, UTF-8). One message = one asteroid on one approach date.
| Field | Type | Notes |
|---|---|---|
| `schema_version` | int | currently `1` |
| `message_id` | string | `{neo_id}:{approach_date}` (best effort if the record has no id) |
| `source` | string | `nasa` or `simulator` |
| `fetched_at` | string | ISO-8601 UTC |
| `approach_date` | string | `YYYY-MM-DD`, the date key from the NASA feed |
| `record` | object | the RAW NASA asteroid object, untouched |

The producer does NOT validate or clean anything (otherwise bad records never reach the worker).
[ASSUMED, Waris to verify on a real response] The worker finds the entry in `record.close_approach_data`
whose `close_approach_date` equals `approach_date`; no match = bad record. NASA sends velocity and miss
distance as strings; the worker converts them.

## Producer rules
- Fetch window: today to today+7 days (NeoWs maximum is 7), every `FETCH_INTERVAL_SECONDS`.
- NASA timeout/5xx/429: exponential backoff, then skip the cycle and try next cycle; never crash.
- The same asteroid is published again every cycle. That is expected; the upsert makes it harmless.
 
## Worker rules 
- Prefetch 1. Ack ONLY after the DB commit.
- Bad data (cannot be fixed by retrying): insert into `failed_records` (with raw body), then
  `basic_reject(requeue=False)` -> dead-letter queue. Never requeue bad data.
- Transient failure (DB down, connection lost): do NOT ack, requeue, retry later.
- If writing to `failed_records` itself fails, treat it as transient (requeue), do not reject.
- Order inside one job: upsert -> commit -> ack.

## `failed_records.error_type` values
`invalid_json`, `missing_field`, `bad_type`, `out_of_range`, `no_matching_approach`, `unknown`

## Simulator
Same shape, `source: "simulator"`, published THROUGH RabbitMQ (never straight into the DB).
Optional `BAD_RECORD_RATE` to mix in broken records for the dead-letter demo.
Example: `contracts/examples/message.json`