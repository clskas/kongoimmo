# Checklist sécurité — KongoImmo

## API (Express)

- [x] **Helmet** — en-têtes HTTP sécurisés (`helmet`)
- [x] **CORS whitelist** — `CORS_ORIGINS` (pas de `*`)
- [x] **JWT depuis env** — `JWT_SECRET` obligatoire si `NODE_ENV=production`
- [x] **Rate limiting** — global + auth OTP (`express-rate-limit`)
- [x] **Validation Zod** — OTP, création bien, favoris, pagination
- [x] **Sanitisation** — téléphone, code OTP, longueur max chaînes
- [x] **Requêtes paramétrées** — `$1, $2…` via `pg` (pas de concat SQL user)
- [x] **Compression gzip** — `compression`
- [x] **Limite body JSON** — 100 KB
- [ ] **Audit routes restantes** — ajouter Zod sur escrow, messages, etc.
- [ ] **bcrypt** — si mots de passe ajoutés (auth actuelle = OTP uniquement)

## Web (Next.js)

- [x] **Secrets côté serveur** — pas de `JWT_SECRET` en `NEXT_PUBLIC_*`
- [x] **Option cookie httpOnly** — `NEXT_PUBLIC_USE_HTTPONLY_AUTH=true` + routes `/api/auth/*`
- [x] **CSRF** — cookies `SameSite=lax` ; API stateless JWT Bearer pour mutations
- [x] **Pas de secrets client** — seul `NEXT_PUBLIC_API_URL` exposé

## Docker / infra

- [x] **Utilisateur non-root** — images API (`kongoimmo`) et Web (`nextjs`)
- [x] **Secrets via env** — `docker-compose.prod.yml` utilise `${JWT_SECRET}` etc.
- [ ] **TLS termination** — configurer nginx/Caddy devant les conteneurs en prod
- [ ] **Rotation JWT_SECRET** — procédure ops à documenter

## Base de données

- [x] **Backup avant migration** — `npm run db:backup`
- [x] **Migrations versionnées** — `api/migrations/`
- [ ] **Chiffrement at-rest** — responsabilité hébergeur PostgreSQL

## Déploiement

- [x] Pipeline CI/CD — `.github/workflows/ci.yml` + `security.yml` (voir docs/CI-CD.md)
- [x] Backup avant migrate dans `scripts/deploy.sh`
- [ ] Configurer secrets GitHub (voir [docs/devsecops.md](devsecops.md))
- [ ] Désactiver `OTP_MOCK` en production
- [ ] Restreindre accès PostgreSQL au réseau interne Docker

## DevSecOps

| Contrôle | Outil |
|----------|--------|
| Dépendances | `npm audit --audit-level=high` |
| Filesystem / images | Trivy (SARIF → GitHub Security) |
| Secrets Git | Gitleaks |
| Qualité | ESLint, TypeScript, Jest, Playwright |
| Images | Docker Hub tags `{sha}` + `:latest` |
| Deploy | SSH + `scripts/deploy.sh` (pull → backup → migrate → up) |

Documentation : [docs/devsecops.md](devsecops.md)

## Revue périodique

1. `npm audit` sur `api/` et `web/`
2. Vérifier logs rate-limit / 401 / 403
3. Tester restauration backup : `psql $DATABASE_URL -f backups/kongoimmo_*.sql`
