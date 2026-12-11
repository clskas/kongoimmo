# CI/CD KongoImmo

| Workflow | Déclencheur | Rôle |
|----------|-------------|------|
| [`ci.yml`](../.github/workflows/ci.yml) | PR et push `main` / `develop` | Tests, sécurité, images, déploiement |
| [`deploy.yml`](../.github/workflows/deploy.yml) | appelé par `ci.yml`, ou manuel | Déploiement + smoke + rollback |
| [`security.yml`](../.github/workflows/security.yml) | PR, push `main`, chaque lundi | CodeQL + rapport Trivy complet |
| [`mobile-release.yml`](../.github/workflows/mobile-release.yml) | tag `mobile-v*` ou manuel | AAB signé (+ Play interne), contrôle iOS |
| [`deploy-smarterasp.yml`](../.github/workflows/deploy-smarterasp.yml) | push `main` si `SMARTERASP_DEPLOY=true` | Ancien hébergement web (FTP) |
| [`dependabot.yml`](../.github/dependabot.yml) | chaque lundi | Mises à jour groupées npm / pub / actions / Docker |

## Flux

```mermaid
flowchart LR
  PR[Pull request] --> CH{Fichiers modifiés}
  CH -->|api| API[API : lint, build, 88 tests + couverture]
  CH -->|web| WEB[Web : lint, types, build]
  CH -->|api ou web| E2E[E2E Playwright]
  CH -->|mobile| MOB[Flutter : analyse + tests]
  CH -->|.github, scripts| LINT[actionlint + ShellCheck]
  PR --> SEC[Sécurité : gitleaks, dependency-review, Trivy CRITICAL]
  CH -->|api, web| IMG[Build images + scan]
  API & WEB & E2E & MOB & SEC & LINT & IMG --> OK[✔ CI OK]

  PUSH[Push develop / main] --> TESTS[Tous les tests] --> PUB[Images GHCR + SBOM + provenance + scan]
  PUB -->|develop| STG[Deploy staging] --> SM1[Smoke]
  PUB -->|main| APPROVE{{Approbation}} --> PROD[Deploy production] --> SM2[Smoke] -->|KO| RB[Rollback auto]
```

### Pourquoi c'est robuste
- **Un seul check obligatoire** : « CI OK » agrège tout ; les jobs ignorés (projet non modifié) comptent comme réussis.
- **Pas d'annulation sur `main` / `develop`** : un nouveau push n'interrompt jamais un déploiement en cours
  (seules les exécutions de PR sont annulées).
- **Runners épinglés** (`ubuntu-24.04`, Flutter 3.32.6) : `ubuntu-latest` est passé en 26.04 et a cassé Playwright.
- **Images publiées seulement si tout est vert**, taguées au SHA du commit (traçables, rejouables).
- **Sécurité bloquante, mais ciblée** : secrets commités, nouvelle dépendance HIGH/CRITICAL dans une PR,
  vulnérabilité CRITICAL corrigeable. Les exceptions vivent dans [`.trivyignore`](../.trivyignore) avec une date
  d'expiration ; à échéance, la CI redevient bloquante.
- **Déploiement transactionnel** : sauvegarde → migrations → démarrage → health check ; si KO, retour
  automatique à la version précédente sur le serveur ; si le smoke test externe échoue, rollback déclenché par la CI.
- **Secrets absents = étape ignorée** (notice) plutôt qu'un pipeline rouge.

### Pourquoi c'est efficace
- Seuls les projets modifiés sont testés en PR ; jobs en parallèle.
- Caches : npm, `.next/cache`, navigateurs Playwright, pub, Flutter, couches Docker (GHA, par service).
- GHCR (registre GitHub) : aucun compte Docker Hub ni secret supplémentaire, `GITHUB_TOKEN` suffit.

## Configuration GitHub (à faire une fois)

### 1. Protection de branche `main` (et `develop`)
Settings → Branches → Add rule (ou Rulesets) :
- Require a pull request before merging
- Require status checks to pass → **CI OK** (et **CodeQL**)
- Require branches to be up to date

### 2. Environnements
Settings → Environments :

| Environnement | Secrets | Variables | Protection |
|---------------|---------|-----------|------------|
| `production` | `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_PATH`, `SMOKE_PHONE` (optionnel) | `API_URL` = `https://api.kongoimmo.cd`, `DEPLOY_COMPOSE_FILE` = `deploy/hetzner/docker-compose.yml` | Required reviewers (vous) · branche `main` uniquement |
| `staging` | mêmes noms | `API_URL`, `DEPLOY_COMPOSE_FILE` | branche `develop` |
| `mobile-release` | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `PLAY_SERVICE_ACCOUNT_JSON` (optionnel) | — | Required reviewers |

Variables de dépôt (Settings → Variables → Actions) :
- `PRODUCTION_API_URL`, `STAGING_API_URL` : URL de l'API intégrée au build de l'image web et de l'app mobile
- `PUBLIC_WEB_URL` : site public (liens confidentialité dans l'app)

Encoder la clé Android (PowerShell) :
```powershell
[Convert]::ToBase64String([IO.File]::ReadAllBytes("C:\keys\kongoimmo-upload.jks")) | Set-Clipboard
```

### 3. Accès du serveur aux images
Rien à faire : chaque déploiement transmet au serveur un jeton GitHub temporaire en lecture
(`packages: read`). Pour un déploiement manuel depuis le serveur avec des images privées :
`docker login ghcr.io` avec un jeton personnel `read:packages`.

## Opérations courantes

| Besoin | Comment |
|--------|---------|
| Publier en production | Fusionner une PR dans `main` → approuver le déploiement dans l'onglet Actions |
| Redéployer / revenir à une version | Actions → **Deploy** → Run workflow → environnement + tag (SHA) |
| Rollback immédiat sur le serveur | `bash scripts/deploy.sh --rollback` |
| Sortir une version mobile | `git tag mobile-v1.0.0 && git push origin mobile-v1.0.0` |
| Accepter temporairement une vulnérabilité | Ajouter l'ID dans `.trivyignore` avec `exp:AAAA-MM-JJ` et une justification |
