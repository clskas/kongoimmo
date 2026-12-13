# CI/CD KongoImmo

| Workflow | Déclencheur | Rôle |
|----------|-------------|------|
| [`ci.yml`](../.github/workflows/ci.yml) | PR et push `main` / `develop` | Tests, sécurité, images, déploiement |
| [`deploy.yml`](../.github/workflows/deploy.yml) | appelé par `ci.yml`, ou manuel | Déploiement + smoke + rollback |
| [`security.yml`](../.github/workflows/security.yml) | PR, push `main`, chaque lundi | CodeQL + rapport Trivy complet |
| [`mobile-release.yml`](../.github/workflows/mobile-release.yml) | appelé par `ci.yml` (push `main`, `mobile/` modifié) ou manuel | Google Play (piste `PLAY_TRACK`) + TestFlight (runner macOS) |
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
  PUB -->|main| PROD[Deploy production] --> SM2[Smoke] -->|KO| RB[Rollback auto]
  SM2 -->|OK et mobile/ modifié| STORES[Google Play piste PLAY_TRACK + TestFlight / App Store]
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
- Require a pull request before merging (0 approbation si vous travaillez seul : on ne peut pas approuver sa propre PR)
- Require status checks to pass → **CI OK** uniquement, source « GitHub Actions »
- Require branches to be up to date
- Do not allow bypassing (s'applique aussi aux administrateurs) ; force-push et suppression interdits

> **Ne pas exiger CodeQL** : `security.yml` ne s'exécute sur une PR que si `api/` ou `web/` changent.
> Un check obligatoire qui ne démarre pas reste « en attente » et bloque la PR indéfiniment
> (PR de doc, mobile, workflows…). Les résultats CodeQL restent visibles dans l'onglet Security.

État sur `clskas/kongoimmo` : protection active sur `main` depuis le 11/12/2026 avec ces réglages.

### 2. Environnements
Settings → Environments :

| Environnement | Secrets | Variables | Protection |
|---------------|---------|-----------|------------|
| `production` | `DEPLOY_HOST`, `DEPLOY_USER`, `DEPLOY_SSH_KEY`, `DEPLOY_PATH`, `SMOKE_PHONE` (optionnel) | `API_URL` = `https://kongoimmo-api.afri-soft.com`, `DEPLOY_COMPOSE_FILE` = `deploy/afrisoft-apps/compose.yml` | Branche `main` uniquement · **pas** de reviewers (déploiement automatique) |
| `staging` | mêmes noms | `API_URL`, `DEPLOY_COMPOSE_FILE` | branche `develop` |
| `mobile-release` | `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `PLAY_SERVICE_ACCOUNT_JSON`, `ASC_KEY_P8`, `ASC_KEY_ID` | `ASC_ISSUER_ID`, `APPLE_TEAM_ID`, `PLAY_TRACK` (défaut `alpha`), `PLAY_ROLLOUT` (optionnel, ex. `0.2` = 20 %) | Branche `main` uniquement · **pas** de reviewers |

> Pour réintroduire une validation humaine plus tard, il suffit d'ajouter des « Required reviewers »
> à l'environnement `production` et/ou `mobile-release` : le pipeline attendra l'approbation.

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
| Publier en production | Fusionner une PR dans `main` : si tout est vert, backend déployé automatiquement, puis apps publiées sur les stores si `mobile/` a changé |
| Notes de version des stores | Éditer `mobile/store/whatsnew-fr-FR.txt` dans la même PR |
| Changer de version majeure/mineure | `version:` dans `mobile/pubspec.yaml` (le dernier chiffre est automatique) |
| Republier les apps sans changement | Actions → **Mobile release** → Run workflow |
| Redéployer / revenir à une version | Actions → **Deploy** → Run workflow → environnement + tag (SHA) |
| Rollback immédiat sur le serveur | `bash scripts/deploy.sh --rollback` |
| Accepter temporairement une vulnérabilité | Ajouter l'ID dans `.trivyignore` avec `exp:AAAA-MM-JJ` et une justification |

## Publication automatique sur les stores

Sur push `main`, si `mobile/` a changé et que **tout** est vert (tests, sécurité, images, déploiement backend
et smoke test) :

| Store | Ce qui se passe | Mise en ligne |
|-------|-----------------|---------------|
| Google Play | AAB signé envoyé sur la piste `PLAY_TRACK` (**alpha** par défaut, `production` ensuite) | Immédiate après la vérification automatique Google (quelques heures), 100 % ou progressive selon `PLAY_ROLLOUT` |
| App Store | Runner macOS : build, signature cloud (clé API) et envoi sur App Store Connect → **TestFlight** | Soumission à la review depuis App Store Connect, puis 24–48 h |

Une plateforme non configurée est ignorée (notice) sans casser le pipeline.

### Prérequis non automatisables (une seule fois)
Les API des stores ne permettent pas de créer une app : la **première version** se publie à la main
(voir [MOBILE-STORES.md](MOBILE-STORES.md)) — fiche, captures, questionnaires (Data safety, classification,
App Privacy), et pour Google Play un premier AAB importé manuellement. Un compte Play **personnel récent**
doit en plus passer 14 jours de test fermé avec 12 testeurs avant d'avoir accès à la production.
Ensuite, chaque mise à jour est 100 % automatique.

Compte de service Google Play : Google Cloud → compte de service + clé JSON → Play Console →
Utilisateurs et autorisations → inviter l'e-mail du compte de service avec le droit « Publier en production ».
