import pg from 'pg';
import dotenv from 'dotenv';

dotenv.config();

const poolConfig: pg.PoolConfig = {
  connectionString:
    process.env.DATABASE_URL || 'postgresql://kongoimmo:kongoimmo_dev@127.0.0.1:5434/kongoimmo',
  max: parseInt(process.env.DB_POOL_MAX || '20', 10),
  min: parseInt(process.env.DB_POOL_MIN || '2', 10),
  idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT_MS || '30000', 10),
  connectionTimeoutMillis: parseInt(process.env.DB_CONN_TIMEOUT_MS || '5000', 10),
};

export const pool = new pg.Pool(poolConfig);

pool.on('error', (err) => {
  console.error('Erreur pool PostgreSQL:', err);
});

export async function query<T extends pg.QueryResultRow = pg.QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<pg.QueryResult<T>> {
  return pool.query<T>(text, params);
}
