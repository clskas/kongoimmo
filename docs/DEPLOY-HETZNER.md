# Déploiement backend sur Hetzner Cloud

Architecture cible (un seul serveur, ~8 €/mois au départ) :

```
Applis mobiles / PWA ──HTTPS 443──► Caddy (Let's Encrypt auto)
                                     └─► API NestJS :4000 (REST + Socket.IO)
                                            └─► PostgreSQL 16 + PostGIS (réseau interne)
Volumes Docker : pgdata · uploads (photos/vidéos) · backups · caddy_data
Sauvegarde quotidienne ──rsync──► Hetzner Storage Box
```

Fichiers : [`deploy/hetzner/`](../deploy/hetzner/) — `docker-compose.yml`, `Caddyfile`,
`provision.sh`, `backup-offsite.sh`, `kongoimmo-backup.cron`, `.env.example`.

> **Production actuelle :** KongoImmo tourne sur le serveur partagé `afrisoft-apps-1` avec les autres apps
> Afrisoft — voir [deploy/afrisoft-apps/README.md](../deploy/afrisoft-apps/README.md). Ce guide reste valable pour un
> serveur dédié.

## 1. Commander les ressources (console.hetzner.cloud)

| Ressource | Choix conseillé | Prix indicatif |
|-----------|-----------------|----------------|
| Serveur | **CX22** (2 vCPU, 4 Go, 40 Go) ou **CAX11** (ARM, moins cher) · Ubuntu 24.04 · Falkenstein / Nuremberg / Helsinki | ~4–6 €/mois |
| Sauvegarde serveur | Option *Backups* (+20 %) | ~1 €/mois |
| Storage Box | **BX11** (1 To) — sauvegardes hors serveur | ~4 €/mois |
| Firewall Cloud | Entrant : 22 (votre IP si possible), 80, 443 TCP + 443 UDP | gratuit |
| Volume (plus tard) | Si les vidéos dépassent ~25 Go : monter un Volume et y déplacer le volume Docker `uploads`, ou passer sur Object Storage | 0,044 €/Go |

> Images ARM (CAX) : les images Docker de la CI sont construites en `linux/amd64`. Pour CAX, ajouter
> `platforms: linux/amd64,linux/arm64` à l'étape `Build & push` de `ci.yml`.

Ajoutez votre clé SSH à la création du serveur.

## 2. DNS

Créer un enregistrement **A** (et AAAA) `api.kongoimmo.cd` → IP du serveur **avant** le premier
démarrage (Caddy en a besoin pour obtenir le certificat).

## 3. Préparer le serveur (une fois)

```bash
scp deploy/hetzner/provision.sh root@IP_SERVEUR:/root/
ssh root@IP_SERVEUR 'bash /root/provision.sh deploy "ssh-ed25519 AAAA... vous@pc"'
```

Le script : mises à jour automatiques, utilisateur `deploy` (docker + sudo), SSH par clé uniquement
(root désactivé), UFW (22/80/443), fail2ban, swap 2 Go, Docker Engine, `/opt/kongoimmo`.

## 4. Installer l'application

```bash
ssh deploy@IP_SERVEUR
git clone <URL_DU_DEPOT> /opt/kongoimmo && cd /opt/kongoimmo
cp deploy/hetzner/.env.example .env
nano .env            # POSTGRES_PASSWORD, JWT_SECRET, API_DOMAIN, CORS_ORIGINS, SERDIPAY_*, IMAGE_PREFIX
chmod 600 .env
docker login ghcr.io # seulement pour un déploiement manuel si les images sont privées
```

Générer les secrets : `openssl rand -base64 48` (JWT) et `openssl rand -base64 32 | tr -d '/+='` (Postgres).

## 5. Premier déploiement

```bash
cd /opt/kongoimmo
KONGOIMMO_IMAGE_TAG=<sha-du-commit-publié-par-la-CI> bash scripts/deploy.sh
```

`deploy.sh` : pull des images → Postgres prêt → **backup** → **migrations** → `up -d` → health check.
Vérifier : `curl https://api.kongoimmo.cd/health` puis `https://api.kongoimmo.cd/api/docs`.

Créer le premier administrateur (après s'être connecté une fois par OTP avec son numéro) :

```bash
docker compose exec postgres psql -U kongoimmo -d kongoimmo \
  -c "UPDATE users SET role='admin' WHERE phone='+243XXXXXXXXX';"
```

## 6. Déploiement continu (GitHub Actions)

Chaque push sur `main` : tests → images `ghcr.io/<propriétaire>/kongoimmo-*:<sha>` → déploiement
(après approbation si activée) → smoke test → rollback automatique en cas d'échec.
Configuration de l'environnement GitHub `production` (secrets `DEPLOY_*`, variables `API_URL` et
`DEPLOY_COMPOSE_FILE=deploy/hetzner/docker-compose.yml`) : voir [CI-CD.md](CI-CD.md#2-environnements).
La clé `DEPLOY_SSH_KEY` doit être dédiée à la CI (clé publique dans `~deploy/.ssh/authorized_keys`).

## 7. Sauvegardes

```bash
sudo cp deploy/hetzner/kongoimmo-backup.cron /etc/cron.d/kongoimmo-backup
# Storage Box : activer SSH dans la console, puis copier la clé du serveur :
ssh-keygen -t ed25519 -f ~/.ssh/id_ed25519 -N ''
cat ~/.ssh/id_ed25519.pub | ssh -p 23 uXXXXX@uXXXXX.your-storagebox.de install-ssh-key
bash deploy/hetzner/backup-offsite.sh     # test manuel
```

Restauration :

```bash
docker compose exec -T postgres pg_restore -U kongoimmo -d kongoimmo --clean --if-exists < db_YYYYMMDD_HHMMSS.dump
docker run --rm -v kongoimmo_uploads:/data -v "$PWD":/in alpine tar -xzf /in/uploads_YYYYMMDD_HHMMSS.tar.gz -C /data
```

**Tester une restauration une fois par trimestre.**

## 8. Exploitation

| Besoin | Commande |
|--------|----------|
| Logs API | `docker compose logs -f --tail=100 api` |
| État | `docker compose ps` |
| Redémarrer | `docker compose restart api` |
| Rollback | `bash scripts/deploy.sh --rollback` (version précédente) ou `KONGOIMMO_IMAGE_TAG=<sha> bash scripts/deploy.sh` |
| Console SQL | `docker compose exec postgres psql -U kongoimmo -d kongoimmo` |

(`COMPOSE_FILE` est défini dans `.env` : chargez-le avec `set -a; source .env; set +a` ou passez `-f deploy/hetzner/docker-compose.yml`.)

Monitoring conseillé : UptimeRobot / Better Stack sur `https://api.kongoimmo.cd/health` (gratuit),
alertes e-mail/SMS ; plus tard Sentry pour les erreurs API et mobile.

## 9. Héberger aussi le web (optionnel)

Dans `.env` : `COMPOSE_PROFILES=web`, `WEB_DOMAIN=kongoimmo.cd`, `CHECK_WEB=true`, puis décommenter
le bloc `{$WEB_DOMAIN}` du `Caddyfile`. L'image web doit être construite avec
`NEXT_PUBLIC_API_URL=https://api.kongoimmo.cd` (build-arg dans la CI).
