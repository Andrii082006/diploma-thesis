# AI Banking 1.0.0 — release notes

**Baseline date:** 2026-12-10. **Scope:** controlled local educational demonstration. **Status:** implemented baseline with user-confirmed functionality; documentation package prepared. No Git tag, published artifact, or production authorization is asserted.

## Delivered

Expo mobile/web banking prototype, FastAPI backend, MongoDB transaction-based persistence, ML classification/anomaly/forecast service, local structured Qwen assistant, tool evidence, budgets/recommendations, preferences, goals, alerts, corrections, guarded navigation, and isolated Docker Edition. The current Docker web URL is localhost:8090. The backend and AI API versions remain 0.1.0 and 0.2.0 respectively; assistant 4.0.1, planner 1.5.1, generator 1.2.0 and model versions are separately tracked.

## Acceptance evidence

Three application images built, four long-running containers healthy, replica primary writable, initialization exit 0, three ML models ready, Ollama reachable. Explicit manual Docker functional checklist: 8/8 PASS; remaining tests generally confirmed by user. Navigation checklist: 11/11. Final backend security: 23 automated PASS plus 3 manually reviewed PASS, not 26 automated checks. The complete evidence register and limitations are in Testing and Evaluation.

## Known limitations and risk acceptance

Synthetic data only. Local HTTP; no certified banking security, high availability or public-production approval. npm audit snapshot has 15 affected package entries, including reachable-code uncertainty around the URL-decoding chain. Host/container/Python dependency security and native builds need separate review. Forecasts are estimates; anomaly signals are not fraud findings; selective accuracy is not general accuracy. LLM numeric/source checks cannot establish semantic correctness for every response. No independently retained restart before/after trace was provided to the documentation author beyond overall user confirmation. A new Docker user may need explicit demo provisioning. The deployment snapshot is not automatically synchronized with development sources.

## Finalization checklist

- [x] Functional baseline and documented scope
- [x] Docker readiness and reported functional testing
- [x] Dated residual risk assessment for local use
- [ ] Install/review this documentation in the actual repository
- [ ] Verify `git status`, ignored secrets/artifacts and the exact commit to release
- [ ] Create a local Git tag only after review, if version control is available and the intended commit is clean
- [ ] Preserve benchmark outputs and the tested deployment snapshot securely

Public release remains blocked. Never commit or publish `.env`, tokens, raw private fixtures, or database volumes. Do not force-add the ignored deployment directory. No source code or dependency upgrades are included in this documentation package.
