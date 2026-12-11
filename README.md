# KongoImmo

Plateforme immobilière de confiance pour la RD Congo — Kinshasa.

![KongoImmo](web/public/kongoimmologo.png)

**Stack:** Node.js + NestJS · Next.js 14 · Flutter 3 · PostgreSQL + PostGIS

## Structure

```
KongoImmo/
├── api/              # REST API (NestJS + TypeScript)
├── web/              # Web app (Next.js 14 + Tailwind)
├── mobile/           # App mobile (Flutter, Android-first)
├── backups/          # Dumps PostgreSQL (gitignored)
├── docs/
│   ├── adr/
│   ├── database/     # Schéma + guide migrations
│   └── security.md   # Checklist sécurité
├── .github/workflows/
│   ├── ci.yml              # Tests, sécurité, images GHCR, déploiement
│   ├── deploy.yml          # Déploiement + smoke + rollback
│   ├── security.yml        # CodeQL + Trivy hebdomadaire
│   └── mobile-release.yml  # AAB signé, contrôle iOS
├── docker-compose.yml       # Dev (PostgreSQL)
├── docker-compose.prod.yml  # Prod (API + Web + DB)
└── README.md
```

## Mise en ligne

- Audit et feuille de route : [docs/AUDIT-2026-12.md](docs/AUDIT-2026-12.md)
- Backend sur Hetzner : [docs/DEPLOY-HETZNER.md](docs/DEPLOY-HETZNER.md)
- Google Play / App Store : [docs/MOBILE-STORES.md](docs/MOBILE-STORES.md)
- Pipeline CI/CD : [docs/CI-CD.md](docs/CI-CD.md)

## Prérequis

- **Node.js** 20+
- **Docker Desktop** (PostgreSQL + PostGIS)
- **Flutter** 3.x (optionnel, mobile)
- **pg_dump** / **psql** (migrations et backup)

## Démarrage rapide

> **Guide détaillé pas à pas :** [docs/TESTING-LOCAL.md](docs/TESTING-LOCAL.md)

### 1. Base de données (dev)

```bash
docker compose up -d
```

PostgreSQL + PostGIS sur `localhost:5436`.

### 2. API

```bash
cd api
cp .env.example .env
npm install
npm run dev
```

API : **http://localhost:4000** · Health : `GET /health`

### 3. Web

```bash
cd web
cp .env.example .env.local
npm install
npm run dev
```

App : **http://localhost:3000**

### 4. Mobile

```bash
cd mobile
flutter pub get
flutter run
# Émulateur Android :
flutter run --dart-define=API_URL=http://10.0.2.2:4000
```

## Fonctionnalités livrées

| Domaine | Contenu |
|---------|---------|
| **Auth** | OTP mock, JWT, pages Gestion/Agence protégées |
| **Biens** | CRUD, recherche, pagination, PostGIS nearby |
| **Web** | Carte OpenStreetMap (react-leaflet), favoris |
| **Mobile** | Client HTTP, données API réelles |
| **Confiance** | Vérifications, escrow, avis, signalements |
| **Gestion** | Dashboards propriétaire / agence |

## Authentification (dev)

```bash
curl -X POST http://localhost:4000/auth/otp/request \
  -H "Content-Type: application/json" \
  -d '{"phone":"+243900000099"}'

curl -X POST http://localhost:4000/auth/otp/verify \
  -H "Content-Type: application/json" \
  -d '{"phone":"+243900000099","code":"123456"}'
```

Comptes seed : voir `docs/database/seed.sql` (ex. `+243900000001` propriétaire).

## Performance

| Couche | Mesures |
|--------|---------|
| **API** | Compression gzip, rate limiting, pagination `/properties`, pool PG configurable, index composites |
| **Web** | `next/image` (Cloudinary), carte lazy-load (`dynamic`), cache ISR 60–300 s sur lectures publiques |
| **API cache** | `Cache-Control` sur `/properties`, `/exchange-rate` |

Variables pool : `DB_POOL_MAX`, `DB_POOL_MIN`, `DB_IDLE_TIMEOUT_MS`.

## Sécurité

Voir [docs/security.md](docs/security.md).

| Variable | Description |
|----------|-------------|
| `JWT_SECRET` | Secret JWT (obligatoire en prod) |
| `CORS_ORIGINS` | Origines autorisées (virgules) |
| `OTP_MOCK` | `false` en production |
| `NEXT_PUBLIC_USE_HTTPONLY_AUTH` | Cookie httpOnly + sessionStorage |

**Docker prod** : secrets via fichier `.env` (non commité), utilisateurs non-root dans les images.

## Migrations & backup

```bash
cd api
npm run db:backup          # → backups/kongoimmo_YYYYMMDD_HHMMSS.sql
npm run db:migrate         # backup auto + migrations pending
npm run db:migrate:prod    # confirmation « oui »
npm run seed               # données de démo (séparé)
```

Guide complet : [docs/database/migrations.md](docs/database/migrations.md)

## CI/CD (GitHub Actions)

| Événement | Ce qui tourne |
|-----------|---------------|
| PR → `main` / `develop` | Tests des seuls projets modifiés (API, web, E2E, mobile), sécurité bloquante, build des images, check agrégé **CI OK** |
| Push `develop` | Tout → images GHCR → déploiement staging → smoke |
| Push `main` | Tout → images GHCR → approbation → déploiement production → smoke → rollback auto si KO |
| Tag `mobile-v*` | AAB Android signé (+ Google Play interne), contrôle de compilation iOS |
| Chaque lundi | CodeQL, rapport Trivy, PR Dependabot groupées |

Configuration (environnements, secrets, protection de branche) : **[docs/CI-CD.md](docs/CI-CD.md)**.

Secrets **production** (`DATABASE_URL`, `JWT_SECRET`, …) : fichier `.env` sur le serveur uniquement — voir `.env.prod.example`.

### Déploiement manuel (prod)

```bash
cp .env.prod.example .env   # remplir sur le serveur
export IMAGE_PREFIX=ghcr.io/clskas KONGOIMMO_IMAGE_TAG=<sha>
docker compose -f docker-compose.prod.yml pull
bash scripts/deploy.sh
```

## Docker

| Fichier | Usage |
|---------|--------|
| `api/Dockerfile` | Image API multi-stage, user `kongoimmo` |
| `web/Dockerfile` | Next.js standalone, user `nextjs` |
| `docker-compose.prod.yml` | Stack complète |

## Endpoints principaux

- `POST /auth/otp/request` · `POST /auth/otp/verify`
- `GET /properties?page=1&limit=20` — pagination
- `GET /properties/nearby?lat=&lng=`
- `GET/POST/DELETE /favorites`
- `POST /uploads/property-image` — stub Cloudinary
- `GET /dashboard/owner` · `GET /dashboard/agency` (JWT)

## Design tokens

| Token | Hex | Usage |
|-------|-----|-------|
| Brun Terre | `#8B5000` | Headers |
| Or Kinshasa | `#D47A00` | CTA, prix |
| Crème Sable | `#FEF3E2` | Fonds |
| Vert Forêt | `#1A7A3C` | Succès |

Polices : **Playfair Display** + **Inter**

## Mock / stub

- SMS OTP — console API en dev
- Taux BCC — seed 2800 CDF/USD
- Mobile Money — escrow simulé
- Cloudinary — URL mock jusqu'à config `CLOUDINARY_*`

## Documentation

- **[Tests locaux (guide pas à pas)](docs/TESTING-LOCAL.md)**
- [ADR 0001 — Stack](docs/adr/0001-stack.md)
- [Schéma SQL](docs/database/schema.sql)
- [Migrations](docs/database/migrations.md)
- [Sécurité](docs/security.md)
- [Tests & régression](docs/testing.md)
- [DevSecOps pipeline](docs/devsecops.md)

## Scripts utiles

```bash
# api/
npm run dev | build | test | test:regression | test:ci | seed
npm run test:db:init   # après docker compose --profile test up -d
npm run db:backup | db:migrate | db:migrate:prod

# web/
npm run dev | build | lint | test:e2e

# Tests régression complets (local)
docker compose --profile test up -d postgres-test
cd api && npm run test:db:init && npm test
cd ../web && npx playwright install chromium && npm run test:e2e

# mobile/
flutter analyze
flutter run --dart-define=API_URL=http://10.0.2.2:4000
```

## Licence

Projet privé — KongoImmo © 2026
