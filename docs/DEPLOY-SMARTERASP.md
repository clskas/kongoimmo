# Deploy KongoImmo sur SmarterASP (AFRISOFT)

Compte : **AFRISOFTTECH-001**  
Site web actuel : **afrisofttest** → `https://afrisofttech-001-site2.btempurl.com`  
Postgres : déjà créé (voir §1).

## Architecture recommandée

| Rôle | Où | URL type |
|------|-----|----------|
| **Web Next.js (PWA)** | Site `afrisofttest` (celui-ci) | `afrisofttech-001-site2.btempurl.com` |
| **API NestJS** | **2ᵉ site** Node (à créer : `+ New Site` → ex. `kongoimmo-api`) | `…-siteN.btempurl.com` |
| **PostgreSQL** | Panel → **Databases** → Postgres | `PG8001.site4now.net:6432` |

Le front et l’API doivent être **deux apps Node distinctes** (ports / démarrage différents).  
Pour l’instant : déployer le **PWA web** ; l’API peut rester en local (`http://10.0.x.x:4000`) jusqu’au 2ᵉ site.

---

## 1. PostgreSQL (déjà créée chez toi)

| Champ | Valeur (capture) |
|-------|------------------|
| Server | `PG8001.site4now.net` |
| Port | **`6432`** (pas 5432) |
| Database | `db_a300e1_kongoim` |
| User | `a300e1_kongoim` |
| Password | *(celui choisi à la création — ne jamais le committer)* |

### `DATABASE_URL` (API)

```env
DATABASE_URL=postgresql://a300e1_kongoim:MOT_DE_PASSE@PG8001.site4now.net:6432/db_a300e1_kongoim?sslmode=require
```

### Appliquer les migrations (depuis ton PC)

```powershell
cd c:\wamp64\www\KongoImmo\api
$env:DATABASE_URL="postgresql://a300e1_kongoim:MOT_DE_PASSE@PG8001.site4now.net:6432/db_a300e1_kongoim?sslmode=require"
npm run db:migrate
# optionnel démo :
# npm run seed:e2e
```

Si le firewall du PC ou SmarterASP bloque l’IP, utilise le **SQL Query** du panel Databases ou un tunnel si fourni.

---

## 2. Variables d’environnement

### Sur le site **Web** (panel SmarterASP → site → Environment / App settings)

```env
NODE_ENV=production
NEXT_PUBLIC_API_URL=https://URL-DE-TON-API
```

Tant que l’API n’est pas en ligne, mets temporairement l’URL LAN ou laisse l’API locale pour les tests PWA (pages statiques).

### Sur le site **API** (quand créé)

Copier [`.env.prod.example`](../.env.prod.example) et renseigner au minimum :

- `DATABASE_URL` (ci-dessus)
- `JWT_SECRET` (long, aléatoire)
- `CORS_ORIGINS=https://afrisofttech-001-site2.btempurl.com`
- `OTP_MOCK=true` (tests) puis `false` en prod SMS
- `SERDIPAY_MOCK=true`

---

## 3. Déploiement automatique GitHub → SmarterASP

Deux méthodes. **Méthode A (panel)** est la plus simple chez SmarterASP.

### Méthode A — Icône GitHub dans le panel (recommandé)

1. Sur **My Websites** → ligne `afrisofttest` → clique l’**icône GitHub**.
2. Autorise le dépôt `afri-soft-com/kongoimmo` (ou ton fork).
3. Paramètres typiques pour le **Web / PWA** :

| Champ | Valeur |
|-------|--------|
| Branch | `main` |
| Application root / Path | `web` |
| Node.js | **20** |
| Install | `npm ci` |
| Build | `npm run build` |
| Start | `npm start` |
| Auto-deploy | **On push** (activé) |

4. Ajoute les env vars (`NEXT_PUBLIC_API_URL`, …) **avant** le premier build.
5. Lance **Deploy** une première fois, puis un `git push` sur `main` pour vérifier le redeploy.

### Méthode B — GitHub Actions + FTP (backup)

Workflow : [`.github/workflows/deploy-smarterasp.yml`](../.github/workflows/deploy-smarterasp.yml)

Secrets GitHub à créer (`Settings` → `Secrets and variables` → `Actions`) :

| Secret | Description |
|--------|-------------|
| `SMARTERASP_FTP_HOST` | Hôte FTP du panel (FTP / File Manager) |
| `SMARTERASP_FTP_USER` | Utilisateur FTP du site |
| `SMARTERASP_FTP_PASSWORD` | Mot de passe FTP |
| `SMARTERASP_FTP_REMOTE_DIR` | Dossier distant (souvent `/` ou `/wwwroot`) |
| `NEXT_PUBLIC_API_URL` | URL publique de l’API |

Push sur `main` (chemins `web/**`) → build Next → upload FTP.

---

## 4. Checklist web PWA

Après deploy :

- [ ] Ouvre `https://afrisofttech-001-site2.btempurl.com`
- [ ] Chrome DevTools → **Application** → Manifest OK
- [ ] Service Worker `sw.js` enregistré
- [ ] Sur Android Samsung : menu navigateur → **Installer l’application** / Ajouter à l’écran d’accueil
- [ ] DNS domaine custom : pointers vers `NS1.SITE4NOW.NET`, `NS2.SITE4NOW.NET`, `NS3.SITE4NOW.NET` (bandeau panel)

---

## 5. Ensuite : 2ᵉ site API

1. Panel → **+ New Site** → Node.js → nom `kongoimmo-api`.
2. GitHub deploy : root = `api`, build `npm ci && npm run build`, start `npm run start:prod` (ou `node dist/main.js`).
3. Env : `DATABASE_URL`, `JWT_SECRET`, `CORS_ORIGINS`, …
4. Test : `GET https://…/health` → `{ "status": "ok" }`
5. Mets à jour `NEXT_PUBLIC_API_URL` sur le site web → rebuild.

---

## 6. Sécurité

- Ne jamais committer `.env` ni mot de passe Postgres / FTP.
- `OTP_MOCK=false` et SerdiPay réels uniquement en prod.
- SSL : activer le certificat gratuit dans le panel (icône cadenas).
