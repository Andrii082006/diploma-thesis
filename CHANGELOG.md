# Changelog

Dates below are milestone dates where supported by the project records, not an exhaustive Git history.

## 1.0.0 — local demonstration baseline (2026-12-10)

- Prepared isolated Docker Edition with three application images, MongoDB replica set, one-shot initialization and same-origin Nginx gateway on localhost:8090.
- Verified four healthy services, category/anomaly/forecast readiness, Ollama model connectivity and user-reported functional tests.
- Navigation Hardening 1.0.0: guarded 11 Back handlers across nine screens; manual regression 11/11.
- Assistant 4.0.1: planner 1.5.1 merchant reconciliation and generator 1.2.0 deterministic transaction-search output; BUG-002 through BUG-004 manually confirmed resolved.
- Retained compatible targeted npm dependency updates; 15 residual package entries remain (5 high, 10 moderate, 0 critical). Public release gate remains closed.
- Added technical documentation and a reproducible local release description. Git tag/publication not created by this documentation package.

## Earlier implementation milestones

- 2026-12-06: transaction atomicity and scoped idempotency hardening; security regression v3 and planner 1.5.0 regression.
- Assistant 4.0.0: tool-derived explainability and Sources & methodology.
- Assistant 3.9.x: financial control UI and separation of legacy previews from real ML/budget modules.
- Assistant 3.8.0: on-demand alerts and category corrections.
- Assistant 3.6.0: savings goals and revision checks.
- Assistant 3.5.0: preferences and financial reserve.
- Assistant 3.4.0: transaction search and what-if capabilities in the evolving assistant.
- Core prototype: authentication, accounts, transaction history, analytics, category/anomaly models, forecasts, budgets and recommendations.

## Planned after 1.0.0 (not delivered)

1.1 AI optimization and comparative evaluation; 1.2 advanced reasoning and Polish/English prompt support; 1.3 bilingual presentation edition and controlled mobile access, subject to security review.
