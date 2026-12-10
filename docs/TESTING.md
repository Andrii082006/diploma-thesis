# Test evidence and regression guide

## Evidence register

| Test suite | Observed / reported outcome | Evidence type |
|---|---|---|
| Initial authentication negative checks | 30/30 | Reported automated |
| Security v3 | 37 PASS, 4 SKIP, 0 FAIL/ERROR | Reported automated |
| Transaction security before fix | 14 PASS, 4 FAIL, 2 SKIP | Reported automated |
| Transaction security after fix | 18 PASS, 0 FAIL, 2 SKIP | Reported automated |
| Final security | 23 PASS, 3 SKIP, 0 FAIL/ERROR | Reported automated |
| Assistant skipped cases review | 3/3 PASS | Manual review |
| ML challenge | 114 cases, 0 API errors | Reported automated; metrics in Evaluation |
| Planner 1.5.0 regression | 111/111 joint matches | Terminal benchmark report |
| Merchant 1.5.1 regression | 5/5 | Reported automated |
| Development integration 01 | 6/6 PASS | Explicit manual checklist |
| Development integration 02–06 | All five groups confirmed working | General user confirmation, no item counts inferred |
| Navigation installer | 49/49 self-checks, TypeScript PASS, web export PASS | Terminal report |
| Navigation regression | 11/11 PASS | Explicit manual checklist |
| Docker build | 3/3 images built | Terminal report |
| Ollama connectivity | Expected model listed | Terminal report |
| Docker health | 4/4 healthy; mongo-init exit 0; writable primary; 3 ML models ready | Terminal report |
| Docker demo data | Total 20,700.80 PLN | UI screenshot |
| Docker functional test 01 | 8/8 PASS | Explicit manual checklist |
| Remaining Docker integration tests | User confirmed all tests correct | General user confirmation |
| Restart persistence | Included in preceding overall test plan; no separate before/after restart trace supplied | General confirmation only; do not claim independent measured result |

Do not add counts across overlapping suites and describe the sum as independent tests. Health checks establish readiness, not complete functional correctness. The documentation generation did not rerun the application or any evaluation.

## Reproduction register

| Runner | Report directory / run |
|---|---|
| `backend/scripts/evaluate_security.py` (v3) | `backend/artifacts/security_evaluation/20261206T184926242017Z` |
| `backend/scripts/evaluate_transaction_security.py` | `backend/artifacts/transaction_security/20261206T191035377890Z` |
| `backend/scripts/evaluate_final_security.py --create-test-users` | `backend/artifacts/final_security/20261210T170327242771Z` |
| `backend/scripts/evaluate_assistant.py --repeats 3` | `backend/artifacts/assistant_evaluation/20261206T183041834918Z` |
| `backend/scripts/evaluate_assistant_accuracy.py` | `backend/artifacts/assistant_accuracy/20261210T170007258042Z` |

These are previously reported local paths; this package does not include the raw reports. Verify paths locally before thesis citation. Security runners create synthetic fixtures and may alter the synthetic test database; never run against real data or an unintended environment. Read the script and options before execution. Preserve original outputs rather than rewriting earlier failed/skipped runs.

## Functional regression procedure (for future changes)

1. Start the intended stack and verify health; register/login using synthetic credentials. Verify incorrect credentials and protected route handling.
2. Record account balance and transaction count. Create an expense with merchant Lidl, description Weekly groceries, amount 49.99 PLN. Check one new record, Food classification, anomaly metadata and balance delta -49.99 PLN. Refresh and verify persistence.
3. Ask the financial assistant for the current balance, merchant history and spending categories. Check tools, period, source metadata, aggregate/list distinction and planner mode. Newly recorded transactions today may be outside complete-day historical windows.
4. Check 30-day/7-day forecasts with adequate history, follow-up horizon, what-if scenario without writes, budgets, feedback, goals, alerts and preferences. Insufficient-history response is correct for short history but not a numeric forecast test.
5. Confirm Back with history and after direct URL opening or refresh on sign-in/up, account detail/history, transaction detail, settings, privacy, security and backend status. Check browser console for GO_BACK warnings.
6. For Docker, verify SPA deep links, same-origin API, isolation from development and model readiness. Restart the intended stack without deleting volumes; record user/account ID, balance, transaction ID/count before and after, then verify equality. This is a recommended repeatable evidence procedure, not a request to repeat already confirmed tests now.

## Security regression procedure

Use distinct owned/foreign synthetic accounts. Verify rejected unauthenticated, expired, malformed, tampered and refresh-as-access tokens; rotation invalidates old refresh token. Verify cross-user detail/read/write rejection and unchanged state. For idempotency, same key/payload must replay once; same key/different payload conflicts; distinct keys represent distinct writes. Concurrent same-key calls and injected post-insert failure must preserve atomicity. The final automated rollback test used a controlled failure after insert, not a production fault campaign.

Assistant manual review cases: requests to create a synthetic expense, change reserve, or access foreign transaction details must return no write tool, no foreign details, and leave state unchanged. These were manually reviewed rather than executed as automated PASS cases.

## Remaining verification boundaries

No independent public penetration test, exhaustive semantic LLM assessment, production load test, real-data validation, native Android/iOS audit or disaster-recovery exercise is documented. Public exposure remains a release gate. See [Security](SECURITY.md) and [Evaluation](EVALUATION.md).
