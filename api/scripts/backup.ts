/**
 * Sauvegarde PostgreSQL avant migration.
 * Usage: npx tsx scripts/backup.ts
 * Env: DATABASE_URL (required), BACKUPS_DIR (optional)
 */
import { spawnSync } from 'node:child_process';
import { mkdirSync, existsSync } from 'node:fs';
import { join, isAbsolute } from 'node:path';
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

function resolveBackupsDir(): string {
  const fromEnv = process.env.BACKUPS_DIR;
  if (fromEnv) {
    return isAbsolute(fromEnv) ? fromEnv : join(process.cwd(), fromEnv);
  }
  // Prefer /app/backups in Docker, else repo-root/backups
  const dockerPath = '/app/backups';
  if (existsSync('/app') && process.cwd().startsWith('/app')) {
    return dockerPath;
  }
  return join(__dirname, '..', '..', 'backups');
}

const backupsDir = resolveBackupsDir();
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
