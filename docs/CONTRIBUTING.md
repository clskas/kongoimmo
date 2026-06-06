# Contribuer à KongoImmo

Merci de votre intérêt pour KongoImmo ! Ce guide s'adresse aux développeurs.

## Prérequis

- Node.js 20+
- Docker Desktop (PostgreSQL + PostGIS)
- Git
- Flutter 3.x (optionnel, pour mobile)

## Démarrage local

```bash
# Base de données
docker compose up -d

# API
cd api
cp .env.example .env
npm install
npm run dev

# Web (autre terminal)
cd web
npm install
npm run dev
```

- API : http://localhost:4000
- Web : http://localhost:3000
- Swagger : http://localhost:4000/api/docs

## Stratégie de branches

1. Partir de `develop` (ou `main` si `develop` n'existe pas encore).
2. Créer `feature/nom-court` ou `fix/description`.
3. Ouvrir une Pull Request vers `develop`.
4. Merge après revue + CI verte.

Voir [ADR 0003 — CI/CD](adr/0003-cicd.md) pour la politique complète.

## Tests et vérifications

Avant de pousser :

```bash
# API — compilation TypeScript
cd api && npm run build

# API — spec OpenAPI synchronisée avec les routes
cd api && npm run docs:check

# Web — build production
cd web && npm run build && npm run lint
```

> **Note :** la suite de tests automatisés (Jest/Vitest) est prévue ; pour l'instant, valider manuellement les endpoints touchés via Swagger ou curl.

## Ajouter ou modifier une route API

1. Implémenter dans `api/src/routes/`.
2. Monter la route dans `api/src/index.ts`.
3. Documenter dans `docs/api/openapi.yaml` (description FR + exemples).
4. Exécuter `npm run docs:check` — doit passer sans erreur.

## Migrations base de données

**Actuellement :**

1. Modifier `docs/database/schema.sql`.
2. Pour un environnement local propre : `docker compose down -v && docker compose up -d`.
3. Mettre à jour `docs/database/seed.sql` si données de démo nécessaires.

**Bientôt :** migrations incrémentales dans `api/migrations/`.

## Documentation

| Type | Emplacement |
|------|-------------|
| API OpenAPI | `docs/api/openapi.yaml` |
| Architecture | `docs/architecture.md` |
| ADR | `docs/adr/` |
| Guides utilisateur (FR) | `docs/utilisateur/` |
| Changelog | `CHANGELOG.md` |

Les guides utilisateur doivent refléter les fonctionnalités **réellement disponibles**. Marquer « bientôt » pour les mocks.

## Style de code

- TypeScript strict, pas de `any` inutile.
- Labels et messages d'erreur API en **français**.
- Suivre les conventions existantes dans chaque dossier (`api/`, `web/`).
- Diff minimal — une PR = un sujet.

## Commits

Messages en français ou anglais, impératif court :

```
feat(api): ajouter filtre par quartier
fix(web): corriger carte sur mobile
docs: mettre à jour openapi escrow
```

## Questions

Ouvrir une issue ou contacter l'équipe produit KongoImmo.
