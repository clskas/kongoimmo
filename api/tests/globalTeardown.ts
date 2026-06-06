import { pool } from '../src/db';

export default async function globalTeardown(): Promise<void> {
  await pool.end();
}
