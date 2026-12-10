# Deployment and operations

## Observed local baseline

Docker Desktop 4.40.0 / Engine 28.0.4 / Compose 2.34.0, Linux amd64 containers, Python 3.14.3 in both service images, Node 22.18.0 for the web build. The release project is `ai-banking-release-local`. Local web address: <http://localhost:8090>. The originally selected port 8080 was occupied and changed to 8090 along with the CORS origins. Do not terminate an unrelated service to reclaim a port.

| Service | Address / port | Scope |
|---|---|---|
| web | 127.0.0.1:8090 → 80 | Only published deployment port |
| backend | backend:8000 | Compose network |
| ai-service | ai-service:8001 | Compose network |
| mongodb | mongodb:27017 | Compose network, rs0 |
| mongo-init | one-shot | Initialize and wait for writable primary |
| Ollama | host.docker.internal:11434 | Existing Windows host |

## Existing Docker Edition

Run Ollama in its own PowerShell terminal if it is not already running:

```powershell
$env:OLLAMA_NO_CLOUD = "1"
$env:OLLAMA_HOST = "127.0.0.1:11434"
try {
    Invoke-RestMethod http://127.0.0.1:11434/api/version -TimeoutSec 3
    ollama list
} catch { ollama serve }
```

Then from the repository root, in a second terminal:

```powershell
Set-Location deployment-local
docker compose config --quiet
docker compose up -d
docker compose ps -a
Invoke-RestMethod http://127.0.0.1:8090/deployment-health
Invoke-RestMethod http://127.0.0.1:8090/api/v1/health
```

Expected: four healthy long-running services; `mongo-init` Exited (0); API environment `local-deployment`. The backend version is 0.1.0; AI service version is 0.2.0. Check internal models and replica set:

```powershell
docker compose exec -T ai-service python -c "import json,urllib.request; print(json.load(urllib.request.urlopen('http://127.0.0.1:8001/api/v1/health')))"
docker compose exec -T mongodb mongosh --quiet --eval "db.hello().isWritablePrimary"
docker compose exec -T backend python -c "import json,urllib.request; print([m['name'] for m in json.load(urllib.request.urlopen('http://host.docker.internal:11434/api/tags',timeout=10))['models']])"
```

A reachable model list proves connectivity, not successful inference. The user also confirmed the assistant's LLM execution in manual Docker testing.

## Rebuild and snapshot preparation

The original deployment installer `prepare-docker-deployment-1.0.0.ps1` copies audited sources, extracts exact Python package versions from separate virtual environments, copies trusted category/anomaly artifacts and builds a separate `deployment-local/` directory. It intentionally refuses to overwrite an existing deployment, including its secret. It does not migrate the development database. Preserve the tested snapshot; do not rerun the original guarded installer over modified source or an existing deployment. If sharing with a new machine, supply a reviewed source/build snapshot and a secret-free configuration template; generate a new secret locally. This documentation installer does not recreate a missing deployment.

Build from the prepared directory:

```powershell
docker compose config --quiet
if ($LASTEXITCODE -ne 0) { throw 'Invalid configuration' }
docker compose --parallel 1 build
if ($LASTEXITCODE -ne 0) { throw 'Build failed' }
docker compose up -d
```

The Python builds use generated requirements locks and pip check. The web build uses npm ci and the existing package lock, Expo `single` output for SPA deep links, `EXPO_PUBLIC_API_URL=/`, and a multi-stage Nginx image. Gateway `try_files` falls back to index.html for app routes; static assets and `.map` files are handled separately. `/api/v1/` proxies to backend with buffering disabled and a 180-second read timeout. The source copy is separate from ongoing development, so rebuilding does not automatically pick up changes outside that snapshot. Base-image tags are not immutable digests; future builds can differ.

## Settings (names only; no secrets)

| Setting | Docker value / purpose |
|---|---|
| ENVIRONMENT | local-deployment |
| MONGODB_URI | mongodb://mongodb:27017/ai_banking?replicaSet=rs0&directConnection=true |
| MONGODB_DATABASE | ai_banking |
| JWT_SECRET_KEY | injected from DEPLOYMENT_JWT_SECRET in local .env |
| CORS_ORIGINS | http://localhost:8090,http://127.0.0.1:8090 |
| AI_SERVICE_URL | http://ai-service:8001 |
| AI_SERVICE_TIMEOUT_SECONDS | 5 |
| AI_CATEGORY_CONFIDENCE_THRESHOLD | 0.55 |
| OLLAMA_URL | http://host.docker.internal:11434 |
| AI_BANKING_LLM_ENABLED | true |
| AI_BANKING_LLM_RESPONSE_ENABLED | true |
| CATEGORY_MODEL_PATH | artifacts/category_classifier.joblib |
| ANOMALY_MODEL_PATH | artifacts/anomaly_detector.joblib |

Do not print resolved Compose configuration (it can expose secret values). Use `docker compose config --quiet` or `--services`. Do not commit deployment `.env`, copy it into images, or reuse the development JWT secret.

## Initialize a synthetic user

Register through Docker Edition first. A new user may have zero assigned accounts. The existing `seed_demo_banking_data_for_user` repository function is used for explicit demo provisioning. The tested empty account showed a total of 20,700.80 PLN after seeding. Use only a newly registered synthetic user; the operation must be scoped to the release stack. From `deployment-local/`:

```powershell
$Email = Read-Host 'Enter Docker demo account email'
@'
import asyncio, os
from urllib.parse import urlparse
from app.core.config import settings
from app.db.mongodb import mongodb
from app.repositories.banking import seed_demo_banking_data_for_user

async def main():
    if settings.environment != 'local-deployment' or urlparse(settings.mongodb_uri).hostname != 'mongodb' or settings.mongodb_database != 'ai_banking':
        raise RuntimeError('Unexpected deployment environment')
    await mongodb.connect()
    try:
        db = mongodb.get_database()
        hello = await db.command('hello')
        if hello.get('setName') != 'rs0' or not hello.get('isWritablePrimary'):
            raise RuntimeError('Writable replica set required')
        email = os.environ['DEMO_EMAIL'].strip()
        if not email:
            raise RuntimeError('Email required')
        users = [u async for u in db.users.find({'$or': [{'email': email}, {'email': email.lower()}, {'email_normalized': email.lower()}]}).limit(2)]
        if len(users) != 1:
            raise RuntimeError('Demo user not unique')
        uid = users[0]['_id']
        if await db.accounts.count_documents({'user_id': uid}):
            raise RuntimeError('Accounts already exist; no changes made')
        await seed_demo_banking_data_for_user(uid)
        print('DEMO DATA SEED | COMPLETED')
    finally:
        await mongodb.close()

asyncio.run(main())
'@ | docker compose exec -T -e "DEMO_EMAIL=$Email" backend python -
if ($LASTEXITCODE -ne 0) { throw 'Demo seed failed' }
```

Run once, not concurrently. Refresh the browser. The demo seeder is an administrative fixture operation, not a public funding endpoint. Historical forecast scenarios require a separate suitable synthetic history fixture; do not invent forecast data or modify real balances.

## Development environment

Run each block in a separate PowerShell terminal, starting from the repository root. Start only services that are not already running.

**1 — MongoDB:**

```powershell
docker compose up -d mongodb
docker compose ps
```

**2 — Ollama:** use the host startup command above. Model: `qwen3:4b-instruct-2507-q4_K_M`.

**3 — AI service:**

```powershell
Set-Location ai-service
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

**4 — Backend:**

```powershell
Set-Location backend
.\.venv\Scripts\Activate.ps1
python -m uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

**5 — Expo:**

```powershell
Set-Location mobile
npx expo start -c --port 8081
```

Press `w` for the web client. Existing development `.env` files and installed virtual environments are prerequisites. For web, `mobile/.env.local` uses `EXPO_PUBLIC_API_URL=http://127.0.0.1:8000`. A native device on a trusted LAN needs a reachable host address instead of its own localhost. Do not expose development services to the public internet.

## Troubleshooting and shutdown

- Port conflict: inspect listeners and Docker published ports; choose an unused loopback port and update both Compose web mapping and allowed CORS origins. Do not stop unknown processes. Current port 8090 is confirmed operational.
- API unavailable: `docker compose ps -a`, then `docker compose logs --tail 80 backend web ai-service mongo-init`. Redact tokens and private data before sharing.
- No accounts: explicitly provision the demo user as above; do not reset MongoDB.
- Ollama unreachable: check the host model list and container connectivity. Do not blindly bind Ollama to all interfaces.
- Insufficient history: expected for a newly created account; use approved synthetic history for forecast tests.
- Stop Docker Edition with `docker compose stop` from `deployment-local/`. Resume with `docker compose up -d`. Never use `down -v` to stop a stack with retained data.

This setup is local-only; public deployment, TLS, backups/recovery and container hardening are separate tasks. See [Security](SECURITY.md).
