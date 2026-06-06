/**
 * Sauvegarde PostgreSQL avant migration.
 * Usage: npx tsx scripts/backup.ts
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import dotenv from 'dotenv';

dotenv.config({ path: join(__dirname, '..', '.env') });

const DATABASE_URL = process.env.DATABASE_URL;
if (!DATABASE_URL) {
  console.error('[backup] DATABASE_URL manquant');
  process.exit(1);
}

const now = new Date();
const stamp = [
  now.getFullYear(),
  String(now.getMonth() + 1).padStart(2, '0'),
  String(now.getDate()).padStart(2, '0'),
  '_',
  String(now.getHours()).padStart(2, '0'),
  String(now.getMinutes()).padStart(2, '0'),
  String(now.getSeconds()).padStart(2, '0'),
].join('');

const backupsDir = join(__dirname, '..', '..', 'backups');
if (!existsSync(backupsDir)) mkdirSync(backupsDir, { recursive: true });

const outFile = join(backupsDir, `kongoimmo_${stamp}.sql`);

console.log(`[backup] Dump vers ${outFile}…`);

const result = spawnSync('pg_dump', [DATABASE_URL, '-f', outFile, '--no-owner', '--no-acl'], {
  stdio: 'inherit',
  shell: process.platform === 'win32',
});

if (result.status !== 0) {
  console.error('[backup] ÉCHEC — migration annulée');
  process.exit(1);
}

console.log('[backup] OK');
