import fs from 'fs';
import path from 'path';
import pg from 'pg';

const SCHEMA_PATH = path.join(__dirname, '../../../docs/database/schema.sql');
const SEED_PATH = path.join(__dirname, '../fixtures/seed.sql');
const MIGRATIONS_DIR = path.join(__dirname, '../../migrations');

export function getTestDatabaseUrl(): string {
  return (
    process.env.DATABASE_URL ||
    'postgresql://kongoimmo:kongoimmo_test@127.0.0.1:5435/kongoimmo_test'
  );
}

export async function initTestDatabase(): Promise<void> {
  const client = new pg.Client({ connectionString: getTestDatabaseUrl() });
  await client.connect();

  try {
    await client.query('DROP SCHEMA public CASCADE');
    await client.query('CREATE SCHEMA public');
    await client.query('CREATE EXTENSION IF NOT EXISTS postgis');
    await client.query('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"');

    const schema = fs.readFileSync(SCHEMA_PATH, 'utf8');
    await client.query(schema);

    const migrations = fs
      .readdirSync(MIGRATIONS_DIR)
      .filter(f => f.endsWith('.sql'))
      .sort();
    for (const file of migrations) {
      if (file === '001_initial.sql') continue; // already in schema.sql
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), 'utf8');
      await client.query(sql);
    }

    const seed = fs.readFileSync(SEED_PATH, 'utf8');
    await client.query(seed);
  } finally {
    await client.end();
  }
}
