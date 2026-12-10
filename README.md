# AI Banking — Release 1.0.0

An educational diploma-project prototype for synthetic personal banking, machine-learning analytics and a local, read-only financial assistant. Release baseline: 10 December 2026. **Local demonstration only; not a banking product or a public-production security approval.**

## Features

- Registration, JWT authentication and account-scoped financial history.
- Synthetic transaction creation with atomic balance updates and idempotent retries.
- ML category classification, anomaly signals and seven-/thirty-day balance forecasts.
- Personal budgets, recommendations, savings goals, alerts and category corrections.
- Local Qwen3 assistant with structured read-only tools, conversational context and evidence summaries.
- Expo mobile/web interface and an isolated Docker web deployment.

## Quick start: existing Docker Edition

Prerequisites: Docker Desktop, Ollama with `qwen3:4b-instruct-2507-q4_K_M`, and the prepared `deployment-local/` snapshot. From the repository root:

```powershell
ollama list
# Start ollama serve separately if Ollama is not running.
Set-Location deployment-local
docker compose up -d
docker compose ps -a
```

Open <http://localhost:8090>. The sole published deployment port is bound to loopback. `mongo-init` exiting with code 0 is expected. Register a synthetic user; new users may have no accounts until the demo seeding function is invoked. Never use real financial or identity data. See [Deployment](docs/DEPLOYMENT.md) for initialization, configuration and operational checks, and [User guide](docs/USER_GUIDE.md) for the application workflow.

For the five-service development environment, see [Deployment — development](docs/DEPLOYMENT.md#development-environment). Development and Docker use separate databases and JWT secrets. The Docker snapshot is intentionally not an automatic mirror of later source edits.

## Documentation

| Document | Scope |
|---|---|
| [Architecture](docs/ARCHITECTURE.md) | Components, trust boundaries, request flows |
| [API](docs/API.md) | Endpoint inventory and contracts |
| [Database](docs/DATABASE.md) | Logical collections, invariants, transactions |
| [Machine learning](docs/MACHINE_LEARNING.md) | Models, data and assumptions |
| [AI assistant](docs/AI_ASSISTANT.md) | Planning, tools, grounding and limitations |
| [Evaluation](docs/EVALUATION.md) | Experimental results and threats to validity |
| [Security](docs/SECURITY.md) | Controls, residual dependency risk and release gates |
| [Deployment](docs/DEPLOYMENT.md) | Development, Docker and troubleshooting |
| [Testing](docs/TESTING.md) | Evidence register and regression procedures |
| [User guide](docs/USER_GUIDE.md) | Demonstration workflow |
| [Changelog](CHANGELOG.md) | Milestones |
| [Release notes](RELEASE_NOTES.md) | Release scope and remaining limitations |

## Versioning and evidence

The project release number is distinct from the backend API version (0.1.0), AI service version (0.2.0), and assistant/model versions. This documentation describes the demonstrated baseline rather than changing those versions. It does not assert that a Git tag or published release already exists. The evidence register distinguishes reported automated results, manual confirmations and unverified conditions. The source of truth for detailed API schemas is the running backend's OpenAPI document.

## Data and distribution

Keep `.env` files, JWT secrets, access/refresh tokens, database volumes, private user data and raw benchmark fixtures out of source control and distribution archives. Do not load untrusted serialized ML models. No software license is asserted here; check the repository's existing licensing terms before redistribution.
