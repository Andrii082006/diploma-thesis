# System architecture

## Scope and design

The system simulates personal banking with synthetic records. The API owns business logic and data authorization. The frontend is a presentation layer, not a financial authority. MongoDB is the only persistent application database; ML and LLM components provide advisory outputs and cannot independently mutate account state.

```mermaid
flowchart TD
  U[Browser / Expo client] --> W[Nginx static SPA and API proxy]
  W --> B[FastAPI banking backend]
  B --> D[(MongoDB replica set rs0)]
  B --> M[FastAPI ML service]
  B --> L[Ollama on Windows host]
  M --> A[Trusted joblib model artifacts]
```

In development the client calls the backend directly on port 8000, without Nginx. In Docker Edition the browser uses the same origin at localhost:8090. The backend, ML service and database have no published Docker ports. Ollama remains on the host for existing GPU acceleration.

| Layer | Technology / baseline | Responsibility |
|---|---|---|
| Client | Expo SDK 57, React Native 0.86.3, React 19.2.3, TypeScript, Expo Router | Navigation, forms, charts, session handling |
| API | Python 3.14.3, FastAPI, Pydantic, async PyMongo | Authentication, authorization, financial logic, tool orchestration |
| Database | MongoDB 7.0, single-member replica set | Persistent synthetic records, atomic transactions |
| ML | Python 3.14.3, scikit-learn, NumPy, pandas, joblib | Category, anomaly, forecast |
| LLM | Ollama, Qwen3 4B Instruct 2507 Q4_K_M | Structured tool plans, constrained answer rendering |
| Gateway | Nginx, Expo production SPA | Static assets, same-origin API proxy, streaming |

## Repository map

`backend/app/api/routes/` contains public API handlers; `schemas/` contains request/response validation; `services/` contains business logic, assistant planning, tools and transaction idempotency; `repositories/` and `db/` handle persistence. `ai-service/app/ml/` holds model logic and `ai-service/artifacts/` holds trusted category/anomaly artifacts. `mobile/src/app/` contains file-based routes and `mobile/src/services/` API clients. `deployment-local/` is a generated source snapshot plus Docker configuration; `docs/` contains documentation. Both Python services use an `app` package, so use separate working directories and interpreters.

## Request flows

**Authentication:** registration validates fields and accepted terms; login verifies the password and issues tokens; protected routes resolve the current user from the access token. Refresh rotation replaces the old token. Ownership is checked server-side for account-specific operations.

**Transaction creation:** validate request and idempotency key, establish ownership, check for a replay, request category/anomaly inference, then commit the idempotency record, account balance update and transaction insertion in one MongoDB transaction. A repeated matching request returns the stored result. A conflicting payload returns a conflict rather than another debit.

**Assistant:** authenticate, load the owned account and conversation context, generate a validated structured plan, reconcile explicit parameters, execute allowed read-only tools, create deterministic evidence and summaries, optionally generate validated natural language, persist the bounded conversation, and deliver the response. Streaming exposes progress and validated output, not unrestricted model tokens.

**Forecast:** aggregate completed transactions into UTC daily cashflows, exclude the incomplete current UTC day, reconcile the as-of balance, and call the ML service. The forecaster fits candidate methods per request and returns points and validation diagnostics. Recommendations and goals consume recorded data and forecasts without moving money.

## Failure boundaries

An unavailable ML service can prevent synthetic transaction creation; a failed write must not partially debit an account. LLM failure may use a deterministic fallback. Missing history should produce an explicit insufficient-history state rather than invented forecasts. Cross-account reads and writes are rejected. The single-member replica set provides transaction semantics but not high availability. This is not a distributed-consensus, disaster-recovery or production-grade banking design.
