# Database design and invariants

MongoDB 7.0 is the sole database. Both environments use a replica set named `rs0` and a logical database `ai_banking`, but have different MongoDB servers/volumes. A single-member replica set supports multi-document transactions without offering failover.

## Logical data model

| Collection / domain | Purpose and relationships |
|---|---|
| `users` | User identity and password hash; owner ID for account resources |
| `accounts` | Owner, account metadata, currency, active status, current and available balance in minor units |
| `transactions` | Account and owner references, signed amount, merchant/description, booking time, category, status and ML evidence |
| Refresh sessions | Token/session lifecycle; see `repositories/sessions.py` for physical schema |
| Transaction idempotency | Scoped request key/fingerprint and stored result; see `services/transaction_idempotency.py` |
| `personal_budgets` | Per-account category limits |
| Recommendation feedback | Scoped recommendation fingerprint and user decision |
| `assistant_conversations` | Owner/account, bounded turns, tool results and evidence snapshots |
| `assistant_preferences` | Response style, financial focus and reserve |
| `savings_goals` | Account-specific declared savings goals and revision |
| `assistant_alert_acknowledgements` | Alert acknowledgement tied to fingerprint |
| Category corrections | Original ML evidence and manual correction information associated with a transaction |

This is a logical model. Exact physical names for domains not given as code literals and all index specifications must be taken from `backend/app/db/indexes.py` and the live repositories, not inferred from this table.

```mermaid
erDiagram
    USER ||--o{ ACCOUNT : owns
    ACCOUNT ||--o{ TRANSACTION : records
    ACCOUNT ||--o{ BUDGET : limits
    ACCOUNT ||--o{ CONVERSATION : scopes
    ACCOUNT ||--o{ SAVINGS_GOAL : declares
    ACCOUNT ||--o{ ALERT_ACKNOWLEDGEMENT : tracks
    ACCOUNT ||--o{ IDEMPOTENCY_RECORD : scopes
```

## Financial invariants

- Amounts and balances are integer minor units; avoid floating-point monetary arithmetic.
- A transaction is scoped to the authenticated owner and account. A foreign ID does not confer access.
- A write updates current and available balances and inserts the transaction together with the idempotency claim/result inside one database transaction.
- A retry with the same owner/account/key and request fingerprint returns the saved response. The key is not a global permission and changed payloads are rejected.
- Recorded booking times are UTC. Historical analysis uses completed transactions and complete UTC days; today's incomplete day is not silently mixed into those windows.
- Category corrections preserve original ML metadata. Goal balances and simulations do not change account balances.

## Persistence and concurrency

Database indexes are created during backend startup. Optimistic revisions protect savings goals and conversation turn updates; the transaction write path handles idempotency conflicts. A forecast is not a general database snapshot across every read. Avoid describing it as strict snapshot isolation.

Docker uses a named volume `ai-banking-release-local_mongodb_data`. The development stack has a separate volume. `docker compose restart` or a normal container recreation should retain volume data. Never use `docker compose down -v` on data that must be retained. No tested backup/restore or high-availability guarantee is established by restart tests. Raw database exports and test fixtures must not be distributed as documentation.
