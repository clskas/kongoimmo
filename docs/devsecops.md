# DevSecOps — CI/CD KongoImmo

Workflow principal : `.github/workflows/devsecops.yml`  
PR `develop` : `.github/workflows/pr-checks.yml` (réutilise devsecops via `workflow_call`)

Les anciens `ci.yml` / `deploy.yml` sont consolidés dans ce pipeline.

## Diagramme

```mermaid
flowchart TD
  subgraph triggers [Déclencheurs]
    PUSH_MAIN[Push main]
    PUSH_DEV[Push develop]
    PR_MAIN[PR → main]
    PR_DEV[PR → develop via pr-checks]
  end

  SEC[1 security-scan]
  QUA[2 quality]
  REG[3 regression-tests]
  BUILD[4 build-and-push]
  DEP[5 deploy VPS]

  PUSH_MAIN --> SEC
  PUSH_DEV --> SEC
  PR_MAIN --> SEC
  PR_DEV --> SEC
  SEC --> QUA --> REG
  REG -->|push main| BUILD --> DEP

  subgraph regression-tests
    DB[(PostgreSQL PostGIS)]
    API_T[Jest API + Supertest]
    E2E_T[Playwright E2E]
    DB --> API_T
    DB --> E2E_T
  end
  REG --- regression-tests
```

## Jobs

| # | Job | Dépend de | Push main | Push develop | PR main |
|---|-----|-----------|-----------|--------------|---------|
| 1 | `security-scan` | — | ✅ | ✅ | ✅ |
| 2 | `quality` | 1 | ✅ | ✅ | ✅ |
| 3 | `regression-tests` | 2 | ✅ | ✅ | ✅ |
| 4 | `build-and-push` | 3 | ✅ | — | — |
| 5 | `deploy` | 4 | ✅ | — | — |

### Job 1 — security-scan

- `npm audit --audit-level=high` (`api/`, `web/`)
- Trivy filesystem (CRITICAL/HIGH → échec)
- Gitleaks
- SARIF → onglet GitHub **Security**

Variables : `AUDIT_LEVEL`, `TRIVY_SEVERITY`.

### Job 2 — quality

- Lint (ESLint + `tsc`), build API/Web
- Tests unitaires (`tests/unit/`, smoke `/health`)
- `docs:check` OpenAPI
- `flutter analyze` (continue-on-error)

### Job 3 — regression-tests

1. Service `postgis/postgis:16-3.4`
2. `npm run test:db:init`
3. `npm run test:ci` (Jest regression)
4. Playwright `npm run test:e2e:ci`

**Échec = pas de build/deploy.**

### Job 4 — build-and-push (main)

- Docker Buildx + cache GHA
- Push `{DOCKERHUB_USERNAME}/kongoimmo-api|web:{sha}` + `:latest`
- Scan Trivy des images avant validation

### Job 5 — deploy (main)

- `appleboy/ssh-action` → `scripts/deploy.sh`
- `KONGOIMMO_IMAGE_TAG=${{ github.sha }}`

Ordre serveur : pull → postgres healthy → **backup** → **migrate** → `compose up` → health curl.

## Secrets GitHub

| Secret | Usage |
|--------|--------|
| `DOCKERHUB_USERNAME` | Images Docker Hub |
| `DOCKERHUB_TOKEN` | Token push/pull |
| `NEXT_PUBLIC_API_URL` | Build Web (URL API publique) |
| `DEPLOY_HOST` | VPS |
| `DEPLOY_USER` | SSH (least privilege) |
| `DEPLOY_SSH_KEY` | Clé privée |
| `DEPLOY_PATH` | Clone git sur le VPS |

### Serveur uniquement (`.env`, jamais GitHub)

`DATABASE_URL`, `JWT_SECRET`, `POSTGRES_*`, `CORS_ORIGINS`, `DOCKERHUB_*`, `KONGOIMMO_IMAGE_TAG` — voir `.env.prod.example`.

## Docker Hub

1. Créer un access token read/write.
2. Secrets `DOCKERHUB_USERNAME` + `DOCKERHUB_TOKEN` dans GitHub.
3. Déploiement traçable via tag **git SHA**.

## Prérequis serveur

- Docker + Compose v2, Git
- `.env` production
- Utilisateur SSH limité (Docker uniquement)
- Reverse proxy TLS recommandé (nginx/Caddy)

```bash
git clone … /opt/kongoimmo
cd /opt/kongoimmo && cp .env.prod.example .env
# éditer .env, puis premier deploy manuel ou attendre CI
```

## Rollback

```bash
cd $DEPLOY_PATH
export KONGOIMMO_IMAGE_TAG=<sha-stable>
export DOCKERHUB_USERNAME=<user>
bash scripts/deploy.sh
```

Restauration SQL : `backups/kongoimmo_*.sql` via `psql` (voir [security.md](security.md)).

## Tests locaux

```bash
# Gates 1–2
cd api && npm ci && npm audit --audit-level=high && npm run lint && npm run build
cd ../web && npm ci && npm audit --audit-level=high && npm run lint && npm run build

# Gate 3 (Postgres requis)
cd api && npm run test:db:init && npm run test:ci
cd ../web && npm run test:e2e:ci

# Images
docker build -t kongoimmo-api:local ./api
docker build -t kongoimmo-web:local --build-arg NEXT_PUBLIC_API_URL=http://localhost:4000 ./web
trivy fs .
```

### Avec [nektos/act](https://github.com/nektos/act)

```bash
act pull_request -W .github/workflows/devsecops.yml -j security-scan -j quality -j regression-tests
act push -W .github/workflows/devsecops.yml -j build-and-push --secret-file .secrets
```

## Intégration backup / migrate

| Script | Rôle |
|--------|------|
| `api/scripts/backup.ts` | `pg_dump` → `backups/kongoimmo_*.sql` |
| `api/scripts/migrate.ts` | Backup obligatoire + SQL versionné |
| `scripts/deploy.sh` | Orchestre backup/migrate dans conteneur API |

`migrate.ts` : `--yes` ou `CI=true` skip confirmation prod.

## Fichiers clés

| Fichier | Rôle |
|---------|------|
| `.github/workflows/devsecops.yml` | Pipeline |
| `.github/workflows/pr-checks.yml` | PR develop |
| `api/Dockerfile` / `web/Dockerfile` | Multi-stage, non-root, HEALTHCHECK |
| `docker-compose.prod.yml` | Images Docker Hub + Postgres |
| `scripts/deploy.sh` | Deploy serveur |

## Bonnes pratiques

- Pas de secrets dans images/compose
- Bases épinglées (`node:20.19.0-alpine3.20`, `postgis:16-3.4`)
- Scan Trivy FS + images
- Deploy uniquement depuis images taguées SHA
- SARIF dans GitHub Security
