import fs from 'fs';
import path from 'path';
import { pool } from './db';

async function seed() {
  const seedPath = path.join(__dirname, '../../docs/database/seed.sql');
  const sql = fs.readFileSync(seedPath, 'utf-8');
  await pool.query(sql);
  console.log('Seed data loaded from docs/database/seed.sql');
  await pool.end();
}

seed().catch((err) => {
  console.error(err);
  process.exit(1);
});
