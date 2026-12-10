# API reference

All paths below are relative to `/api/v1` on the banking backend unless explicitly noted. This is a functional inventory, not a replacement for OpenAPI. Exact schemas and status codes should be checked against the installed build. Development schema: <http://127.0.0.1:8000/openapi.json>; interactive documentation: <http://127.0.0.1:8000/docs>. Docker exposes API requests at `http://localhost:8090/api/v1/`; the gateway does not explicitly proxy `/docs` or `/openapi.json`.

## Authentication and banking

| Method | Path | Purpose |
|---|---|---|
| GET | `/health` | Service and database health |
| POST | `/auth/register` | Register synthetic user; accepted_terms required |
| POST | `/auth/login` | Issue token pair |
| POST | `/auth/refresh` | Rotate refresh token |
| POST | `/auth/logout` | End refresh session |
| GET | `/auth/me` | Current user |
| GET | `/accounts` | Owned accounts |
| GET | `/accounts/{account_id}` | Owned account detail |
| GET | `/accounts/{account_id}/transactions` | Transaction history |
| POST | `/accounts/{account_id}/transactions` | Create synthetic transaction |
| GET | `/transactions/{transaction_id}` | Owned transaction detail |
| GET | `/dashboard` | Account overview |
| GET | `/analytics` | Financial aggregates |
| POST | `/assistant/message` | Legacy deterministic assistant |

Protected calls use `Authorization: Bearer <access_token>`. Login/register request bodies use JSON. Do not log or publish tokens. Monetary amounts use signed integer minor units (PLN grosz). Identifiers are serialized MongoDB ObjectIds.

## Transaction creation

Example body (a 49.99 PLN expense):

```json
{"merchant":"Lidl","description":"Weekly groceries","amount_minor":-4999}
```

Supply `Idempotency-Key` with a fresh UUIDv4 per intended operation; reuse the same key and payload when retrying that operation. Amount must be nonzero and within the schema bounds of -100000000 to 100000000 minor units. Success is HTTP 201, including the recorded transaction and balance result. Matching replays return the original result, not a new debit. Changed payload under the same scoped key is HTTP 409. Invalid input/key yields 422; absent/invalid authentication yields 401; missing or foreign resource yields 404. Inactive account can return 409. AI or database failures use service error responses; clients should not assume an ambiguous network failure means a write did not commit.

## ML and financial management

| Method | Path | Purpose |
|---|---|---|
| POST | `/ml/category/predict` | Category prediction |
| POST | `/ml/anomaly/predict` | Anomaly prediction |
| GET | `/ml/forecast/{account_id}?horizon_days=30` | Forecast (7 or 30 days) |
| GET | `/ml/recommendations/{account_id}` | Advisory recommendations |
| POST | `/ml/recommendations/{account_id}/feedback` | Record feedback |
| GET, POST | `/ml/budgets/{account_id}` | Read/update personal budgets |
| GET, POST | `/ml/assistant/preferences/{account_id}` | Read/update assistant preferences |
| GET, POST | `/ml/assistant/savings-goals/{account_id}` | Read/update declared goals |
| GET, POST | `/ml/assistant/alerts/{account_id}` | Calculate/acknowledge alerts |
| GET | `/ml/assistant/category-corrections/{account_id}` | Correction history |
| POST | `/ml/assistant/category-corrections/{account_id}/{transaction_id}` | Correct a category |

Budgets are per category over the last 28 complete UTC days; zero limit removes the budget. Goals use revisions to detect concurrent updates. Goal savings are declarations, not transfers. Alert acknowledgements apply to a particular evidence fingerprint.

## Financial assistant

| Method | Path |
|---|---|
| POST | `/ml/assistant/query` |
| POST | `/ml/assistant/query/stream` |
| GET | `/ml/assistant/conversations?account_id={account_id}` |
| GET | `/ml/assistant/conversations/{conversation_id}?account_id={account_id}` |

Example query body:

```json
{"account_id":"000000000000000000000001","message":"What is my current account balance?"}
```

The account ID above is illustrative; replace it with an owned ID. Message length is 1–2000 characters. An optional conversation ID enables context. The response includes tool results, answer text and available planner/generator/evidence metadata. The stream uses newline-delimited JSON; clients should process complete lines, not assume a network chunk equals one event. Tool failures and insufficient data must remain explicit.

## Internal ML API

The AI service is not published by Docker. Its `/api/v1/health`, `/api/v1/models/category/predict`, `/api/v1/models/anomaly/predict`, and `/api/v1/models/forecast/predict` endpoints are for backend-to-service use. Category inference accepts merchant and description; anomaly inference uses category, amount and booking time; forecast inference uses dated daily income/expense, as-of balance, currency and horizon. See [Machine learning](MACHINE_LEARNING.md) for semantics. These internal contracts are not intended as public interfaces.

## Export the authoritative schema locally

```powershell
Invoke-WebRequest http://127.0.0.1:8000/openapi.json -UseBasicParsing -OutFile .\docs\openapi-development.json
```

This optional command exports the actual development schema. Inspect it before sharing; do not export headers, token values, live data or `.env` files. This documentation package does not fabricate a full OpenAPI snapshot.
