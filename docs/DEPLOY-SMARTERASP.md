# Deploy KongoImmo — tout sur SmarterASP

API Node + Web Next.js + **PostgreSQL SmarterASP** (sans PostGIS).
Géoloc via colonnes `lat`/`lng` + formule **Haversine SQL** (suffisant pour la proximité en RDC).

## Architecture

| Composant | Cible |
|-----------|--------|
| API NestJS | SmarterASP Node.js |
| Web Next.js | SmarterASP Node / reverse proxy |
| PostgreSQL | **Postgres SmarterASP** (vanilla, pas de PostGIS) |
| Paiements / OTP | SerdiPay (`SERDIPAY_MOCK=true` en sandbox) |

## 1. Base de données (SmarterASP Postgres)

1. Créer une base PostgreSQL dans le panel SmarterASP.
2. Renseigner dans `.env` :

```env
DATABASE_URL=postgresql://USER:PASSWORD@HOST:5432/DBNAME?sslmode=require
```

3. Migrations + seed démo :

```bash
cd api
npm ci
set BACKUPS_DIR=../backups
npm run db:migrate:prod
npm run seed:e2e
```

La migration `009_lat_lng_haversine.sql` rend la géoloc compatible **sans PostGIS**.

## 2. Variables d’environnement

Copier [`.env.prod.example`](../.env.prod.example) vers `.env` sur le serveur.

Critiques : `JWT_SECRET`, `CORS_ORIGINS`, `OTP_MOCK=false` en prod SMS,
`SERDIPAY_MOCK=true` tant que les clés manquent, `BACKUPS_DIR` persistant.

## 3. Déploiement API

```bash
cd api && npm ci && npm run build
```

Publier via FTP / File Manager. Startup : `dist/main.js` ou `npm run start:prod`.
Vérifier : `GET https://votre-api…/health`

Docker compose reste optionnel pour le **dev local** uniquement.

## 4. Déploiement Web

```bash
cd web && npm ci
# NEXT_PUBLIC_API_URL=https://votre-api...
npm run build
```

## 5. Auth mobile (PIN + session)

- 1ère connexion : OTP SMS une fois → création d’un **PIN local** (évite SMS à chaque ouverture).
- Session JWT longue (365 j) : reste connecté jusqu’à déconnexion explicite.
- Déverrouillage quotidien via PIN (pas de nouvel SMS).

## 6. Checklist go-live

- [ ] `DATABASE_URL` Postgres SmarterASP
- [ ] Migrations + backup `BACKUPS_DIR`
- [ ] CORS + JWT + rate-limit
- [ ] SerdiPay mock ou sandbox
- [ ] Smoke `scripts/smoke.sh`
- [ ] Pas de secrets dans Git
