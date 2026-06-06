# Migrations base de données

Système backup-first pour PostgreSQL + PostGIS.

## Structure

```
api/
├── migrations/
│   ├── 001_initial.sql      # Schéma complet (ex schema.sql)
│   └── 002_performance_indexes.sql
├── scripts/
│   ├── backup.ts / backup.ps1 / backup.sh
│   └── migrate.ts / migrate.ps1 / migrate.sh
backups/
└── kongoimmo_YYYYMMDD_HHMMSS.sql
```

## Prérequis

- `pg_dump` et `psql` dans le PATH (client PostgreSQL)
- `DATABASE_URL` dans `api/.env`

## Commandes npm

```bash
cd api

# Sauvegarde seule
npm run db:backup

# Migration dev (backup auto puis SQL pending)
npm run db:migrate

# Migration production (confirmation « oui »)
npm run db:migrate:prod
```

## Windows (PowerShell)

```powershell
cd api
.\scripts\backup.ps1
.\scripts\migrate.ps1
.\scripts\migrate.ps1 -Prod   # confirmation requise
```

## Linux / macOS

```bash
cd api
./scripts/backup.sh
./scripts/migrate.sh
./scripts/migrate.sh --prod
```

## Workflow recommandé

1. **Backup** — toujours exécuté automatiquement avant migrate
2. **Créer** un fichier `api/migrations/00N_description.sql`
3. **Tester** en local : `npm run db:migrate`
4. **Seed** séparé : `npm run seed` (données de démo, pas en prod)
5. **Prod** : `npm run db:migrate:prod` après revue

## Suivi

Les migrations appliquées sont enregistrées dans `schema_migrations` :

```sql
SELECT * FROM schema_migrations ORDER BY version;
```

## Docker dev vs migrations

- `docker-compose.yml` charge encore `docs/database/schema.sql` + `seed.sql` à la **première** création du volume.
- Pour une base existante, utilisez le système de migrations plutôt que de recréer le volume.

## Restauration

```bash
psql "$DATABASE_URL" -f backups/kongoimmo_20260606_131500.sql
```

## Échec de migration

Si une migration échoue, la transaction est annulée (`ROLLBACK`). Corrigez le SQL et relancez — les versions déjà appliquées ne seront pas rejouées.
