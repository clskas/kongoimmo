# KongoImmo sur le serveur partagé `afrisoft-apps-1`

KongoImmo est hébergé sur le serveur Hetzner `afrisoft-apps-1` (5.222.69.164), à côté de SafeAlert, Reserva et
CongoWash. Il réutilise l'infrastructure commune de `/opt/apps/infra` sans la modifier :

| Élément | Où |
|---------|----|
| Base de données | base `kongoimmo` (rôle `kongoimmo`) dans `infra-postgres-1` (PostGIS 17), sauvegardée chaque nuit par `/opt/apps/backup/pg-backup.sh` avec les autres bases |
| HTTPS | Caddy commun `infra-caddy-1`, site `/opt/apps/infra/caddy/sites/kongoimmo.caddy` |
| API | conteneur `kongoimmo-api-1` → https://kongoimmo-api.afri-soft.com |
| Site web | conteneur `kongoimmo-web-1` → https://kongoimmo.afri-soft.com |
| Secrets | `/opt/apps/kongoimmo/.env` (root, chmod 600), généré par `setup-server.sh` |
| Fichiers des annonces | volume Docker `kongoimmo_uploads` |

## Mise en place (une fois)

1. **DNS** (Cloudflare, zone `afri-soft.com`) : deux enregistrements **A** vers `5.222.69.164`, proxy désactivé
   (« DNS only », comme `safealert-api`) : `kongoimmo-api` et `kongoimmo`.
2. **Serveur** : `bash setup-server.sh` (idempotent) — base, extensions, `.env`, site Caddy validé puis rechargé.
3. **GitHub**, environnement `production` :
   - secrets `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_PATH` (`/opt/apps/kongoimmo`), `DEPLOY_KNOWN_HOSTS`, `DEPLOY_SSH_KEY` ;
   - variables `API_URL`, `DEPLOY_COMPOSE_FILE` (`deploy/afrisoft-apps/compose.yml`) ;
   - variables du dépôt `PRODUCTION_API_URL`, `PUBLIC_WEB_URL` (URL compilée dans le site web et l'app mobile).
4. **Fournisseurs** dans `/opt/apps/kongoimmo/.env` : SMTP (codes par e-mail) et SerdiPay (SMS + Mobile Money).
   Sans eux, la connexion par ce canal répond « réessayez plus tard » et les paiements sont refusés — jamais simulés.

## Déploiement

Automatique à chaque push sur `main` dont la CI est verte : la CI copie `scripts/deploy.sh` et le compose dans
`/opt/apps/kongoimmo` (le serveur n'a pas accès au dépôt), puis sauvegarde → migrations → redémarrage → health check →
smoke test, avec retour automatique à la version précédente en cas d'échec. Les images sont tirées de GHCR avec le
jeton éphémère de l'exécution (elles restent privées).

Manuel : Actions → **Deploy** → Run workflow (environnement, tag = SHA du commit).

## Exploitation

```bash
cd /opt/apps/kongoimmo
docker compose -f deploy/afrisoft-apps/compose.yml ps
docker compose -f deploy/afrisoft-apps/compose.yml logs -f --tail=100 api
cat .deploy-state/compose/history.log         # historique des déploiements
bash scripts/deploy.sh --rollback             # retour à la version précédente (avec IMAGE_PREFIX du .env)
```

Le nettoyage d'images de `deploy.sh` ne touche qu'aux images `kongoimmo-*` (serveur partagé).
