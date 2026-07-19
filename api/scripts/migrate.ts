/**
 * Exécute les migrations SQL numérotées depuis api/migrations/.
 * 1. Backup obligatoire
 * 2. Applique les fichiers pending
 * 3. Enregistre dans schema_migrations
 *
 * Usage: npx tsx scripts/migrate.ts [--prod]
 */
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import readline from 'node:readline';
import pg from 'pg';
import dotenv from 'dotenv';
import { buildPoolConfig } from '../src/database/pool-config';

dotenv.config({ path: join(__dirname, '..', '.env') });

const isProd = process.argv.includes('--prod');
const skipConfirm = process.argv.includes('--yes') || process.env.CI === 'true';
const DATABASE_URL = process.env.DATABASE_URL;

async function confirmProd(): Promise<boolean> {
  if (!isProd || skipConfirm) return true;
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise((resolve) => {
    rl.question('⚠️  Migration PRODUCTION — taper "oui" pour continuer: ', (answer) => {
      rl.close();
      resolve(answer.trim().toLowerCase() === 'oui');
    });
  });
}

async function main() {
  if (!DATABASE_URL) {
    console.error('[migrate] DATABASE_URL manquant');
    process.exit(1);
  }

  if (!(await confirmProd())) {
    console.log('[migrate] Annulé');
    process.exit(0);
  }

  console.log('[migrate] Backup obligatoire…');
  const backup = spawnSync('npx', ['tsx', 'scripts/backup.ts'], {
    cwd: join(__dirname, '..'),
    stdio: 'inherit',
    shell: true,
  });
  if (backup.status !== 0) {
    console.error('[migrate] Backup échoué — migration annulée');
    process.exit(1);
  }

  const pool = new pg.Pool(buildPoolConfig(DATABASE_URL));
  const client = await pool.connect();

  try {
    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        version VARCHAR(255) PRIMARY KEY,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const applied = await client.query<{ version: string }>(
      'SELECT version FROM schema_migrations ORDER BY version'
    );
    const appliedSet = new Set(applied.rows.map((r) => r.version));

    const migrationsDir = join(__dirname, '..', 'migrations');
    const files = readdirSync(migrationsDir)
      .filter((f) => /^\d{3}_.+\.sql$/.test(f))
      .sort();

    let count = 0;
    for (const file of files) {
      const version = file.replace(/\.sql$/, '');
      if (appliedSet.has(version)) {
        console.log(`[migrate] Déjà appliqué: ${file}`);
        continue;
      }

      const sql = readFileSync(join(migrationsDir, file), 'utf8');
      console.log(`[migrate] Application: ${file}…`);

      await client.query('BEGIN');
      try {
        await client.query(sql);
        await client.query('INSERT INTO schema_migrations (version) VALUES ($1)', [version]);
        await client.query('COMMIT');
        console.log(`[migrate] ✓ ${file}`);
        count++;
      } catch (err) {
        await client.query('ROLLBACK');
        console.error(`[migrate] ✗ Échec sur ${file}:`, err);
        process.exit(1);
      }
    }

    if (count === 0) {
      console.log('[migrate] Aucune migration en attente');
    } else {
      console.log(`[migrate] ${count} migration(s) appliquée(s) avec succès`);
    }
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error('[migrate] Erreur fatale:', err);
  process.exit(1);
});
