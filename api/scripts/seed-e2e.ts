/**
 * Seed E2E riche pour démo locale / staging.
 * Usage: npm run seed:e2e
 * Requires DATABASE_URL. Idempotent via ON CONFLICT where possible.
 */
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { Client } from 'pg';
import dotenv from 'dotenv';
import { buildPoolConfig } from '../src/database/pool-config';

dotenv.config({ path: join(__dirname, '..', '.env') });

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('[seed:e2e] DATABASE_URL manquant');
  process.exit(1);
}

const sqlPath = join(__dirname, '..', '..', 'docs', 'database', 'seed-e2e.sql');
const fallback = join(__dirname, 'seed-e2e.sql');
const file = existsSync(sqlPath) ? sqlPath : fallback;

async function main() {
  const sql = readFileSync(file, 'utf8');
  const client = new Client(buildPoolConfig(DATABASE_URL));
  await client.connect();
  console.log(`[seed:e2e] Applying ${file}…`);
  try {
    await client.query('BEGIN');
    // Ensure geo works without PostGIS
    await client.query(`
      ALTER TABLE properties ADD COLUMN IF NOT EXISTS lat DOUBLE PRECISION;
      ALTER TABLE properties ADD COLUMN IF NOT EXISTS lng DOUBLE PRECISION;
    `);
    try {
      await client.query('ALTER TABLE properties ALTER COLUMN location DROP NOT NULL');
    } catch {
      /* column may not exist or already nullable */
    }
    await client.query(sql);
    await client.query('COMMIT');
    console.log('[seed:e2e] OK');
  } catch (e) {
    await client.query('ROLLBACK');
    console.error('[seed:e2e] ÉCHEC', e);
    process.exit(1);
  } finally {
    await client.end();
  }
}

main();
