# Stratégie de tests — KongoImmo

## Vue d'ensemble

KongoImmo utilise une stratégie de tests en trois couches :

| Couche | Outil | Emplacement | CI |
|--------|-------|-------------|-----|
| **Unitaires** | Jest | `api/tests/unit/` | `ci.yml` (job `api`) |
| **Régression API** | Jest + Supertest | `api/tests/regression/` | `ci.yml` + `devsecops.yml` |
| **Régression Web (E2E)** | Playwright | `web/e2e/` | `ci.yml` + `devsecops.yml` |

Les tests de régression bloquent le pipeline DevSecOps **avant** le build Docker et le déploiement.

## Exécution locale

### Prérequis

- Node.js 20+
- Docker Desktop (PostgreSQL + PostGIS)

### Base de données de test

```bash
# Démarrer PostgreSQL dédié aux tests (port 5435)
docker compose --profile test up -d postgres-test

# Initialiser schéma + seed minimal
cd api
npm run test:db:init
```

Variable par défaut : `postgresql://kongoimmo:kongoimmo_test@127.0.0.1:5435/kongoimmo_test`

### Tests API

```bash
cd api
npm install
npm test                  # Tous les tests (unit + régression)
npm run test:regression   # Régression uniquement
npm run test:ci           # Mode CI avec couverture
```

### Tests Web (E2E)

Démarrer l'API et la DB de test, puis :

```bash
# Terminal 1 — API (avec DB de test)
cd api
DATABASE_URL=postgresql://kongoimmo:kongoimmo_test@127.0.0.1:5435/kongoimmo_test npm run dev

# Terminal 2 — Web + Playwright
cd web
npm install
npx playwright install chromium
npm run test:e2e
```

Playwright démarre automatiquement API (port **4001**) et Web (port **3001**) en local, avec initialisation de la base de test. Variables optionnelles : `PLAYWRIGHT_API_PORT`, `PLAYWRIGHT_WEB_PORT`, `PW_REUSE_SERVER=true` pour réutiliser des serveurs déjà lancés.

## Couverture fonctionnelle

### API (régression)

- **Auth** : OTP request → verify → JWT ; rejet OTP invalide
- **Properties** : liste, filtres (commune, type, budget), détail, création (auth), pagination
- **Favorites** : ajout / suppression (auth requis)
- **Escrow** : machine à 5 étapes (initiate → accept → pay → keys → release)
- **Verifications** : identité et bien (mock auto-approve)
- **Dashboard** : propriétaire et agence (tokens seed)
- **Exchange rate** : USD/CDF

### Web (E2E)

- Splash → Home
- Recherche (biens + marqueurs carte)
- Détail bien
- Login OTP mock
- Routes protégées (redirection)
- Gestion / Agence avec auth

## Mocks externes

| Service | Comportement en test |
|---------|---------------------|
| SMS OTP | `OTP_MOCK=true` — code retourné dans la réponse API |
| Mobile Money | Escrow simulé en base (pas d'appel réseau) |
| BCC taux | Seed fixe 2800 CDF/USD |
| Cloudinary | Non sollicité par les tests de régression |

## CI/CD

Voir [docs/devsecops.md](devsecops.md) pour le pipeline complet.

Ordre DevSecOps :

1. `security-scan`
2. `quality` (lint, build)
3. **`regression-tests`** ← gate obligatoire
4. `build-and-push`
5. `deploy`

## Manifeste

Liste détaillée : [docs/testing/regression-manifest.md](testing/regression-manifest.md)
