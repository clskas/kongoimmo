# Deploy KongoImmo — SmarterASP + Supabase (Postgres)

Ce guide couvre l’hébergement **web + API Node** sur [SmarterASP](https://www.smarterasp.net/)
avec une base **PostgreSQL hébergée** (recommandé : [Supabase](https://supabase.com/), ou Postgres SmarterASP **sans PostGIS**).

## Architecture

| Composant | Cible |
|-----------|--------|
| API NestJS | SmarterASP Node.js app (ou IIS reverse proxy → Node) |
| Web Next.js | SmarterASP Node / static export selon plan |
| PostgreSQL | Supabase (`DATABASE_URL`) **ou** Postgres SmarterASP |
| PostGIS | **Non requis** — géoloc via colonnes `lat`/`lng` + Haversine |
| Paiements / OTP | SerdiPay (`SERDIPAY_*`, `SERDIPAY_MOCK=true` en sandbox) |

## 1. Base de données (Supabase recommandé)

1. Créer un projet Supabase → **Settings → Database → Connection string** (URI).
2. Copier dans `.env` :

```env
DATABASE_URL=postgresql://postgres:YOUR_PASSWORD@db.YOUR_REF.supabase.co:5432/postgres?sslmode=require
```

3. Depuis une machine avec `psql` / `pg_dump` :

```bash
cd api
npm ci
# Backup obligatoire avant migrate
set BACKUPS_DIR=../backups   # PowerShell: $env:BACKUPS_DIR="..\backups"
npm run db:migrate:prod
npm run seed:e2e
```

Les migrations `009_lat_lng_haversine.sql` rendent la géoloc compatible **sans PostGIS**.

## 2. Variables d’environnement production

Copier [`.env.prod.example`](../.env.prod.example) vers `.env` sur le serveur / panel SmarterASP.

Points critiques :

- `JWT_SECRET` long et aléatoire
- `CORS_ORIGINS` = URL publique du front
- `OTP_MOCK=false` en prod réelle (sinon `true` pour smoke staging)
- `SERDIPAY_MOCK=true` tant que les clés sandbox ne sont pas fournies
- `BACKUPS_DIR` = chemin persistant (volume ou dossier hors deploy)

## 3. Déploiement API sur SmarterASP

1. Build local :

```bash
cd api && npm ci && npm run build
```

2. Publier le dossier `api/` (ou artefact `dist/` + `package.json` + `node_modules` prod) via **FTP / File Manager**.
3. Dans le panel Node :

   - Startup file : `dist/main.js` (ou `npm run start:prod`)
   - Port : celui assigné par SmarterASP
   - Env vars : coller le contenu de `.env`

4. Vérifier : `GET https://votre-api.smarterasp.net/health`

### Alternative Docker (VPS / staging)

Conserver `docker-compose.prod.yml` pour un VPS ; ce n’est **pas** la cible exclusive.
SmarterASP = Node + FTP ; Docker reste optionnel en local/staging.

## 4. Déploiement Web (Next.js)

```bash
cd web && npm ci
# NEXT_PUBLIC_API_URL=https://votre-api...
npm run build
```

Publier `.next` + `package.json` (mode `next start`) ou configurer le panel pour Node Next.js.

## 5. CI/CD GitHub Actions

Pipeline (`.github/workflows/devsecops.yml`) :

1. Security → 2. Quality (Jest unit `--config jest.config.js`) → 3. Regression → 4. Build images → 5. Deploy SSH (VPS) → 6. Smoke (`scripts/smoke.sh`)

Pour SmarterASP sans SSH Docker : déployer manuellement ou ajouter un job FTP (`SamKirkland/FTP-Deploy-Action`) pointant vers le dossier Node.

Smoke attendu :

- `GET /health`
- `POST /auth/otp/request` + verify (mock)
- `GET /properties`

Secrets utiles : `SMOKE_API_URL`, `SMOKE_PHONE`, `SERDIPAY_*`.

## 6. Checklist go-live

- [ ] `DATABASE_URL` Supabase / Postgres vanilla
- [ ] Migrations appliquées + backup dans `BACKUPS_DIR`
- [ ] `seed:e2e` uniquement sur staging / démo
- [ ] CORS + JWT + rate-limit OK
- [ ] SerdiPay mock ou clés sandbox
- [ ] Smoke post-deploy vert
- [ ] Pas de `.env` / logs / secrets dans Git
