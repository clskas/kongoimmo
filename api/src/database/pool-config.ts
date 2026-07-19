import type pg from 'pg';

/**
 * Config pool PostgreSQL partagée (API Nest + scripts migrate/seed).
 * Soft-SSL par défaut en prod hors localhost (certificats SmarterASP).
 */
export function buildPoolConfig(connectionString?: string): pg.PoolConfig {
  const url =
    connectionString ||
    process.env.DATABASE_URL ||
    'postgresql://kongoimmo:kongoimmo_dev@127.0.0.1:5436/kongoimmo';

  const poolConfig: pg.PoolConfig = {
    connectionString: url,
    max: parseInt(process.env.DB_POOL_MAX || '20', 10),
    min: parseInt(process.env.DB_POOL_MIN || '2', 10),
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT_MS || '30000', 10),
    connectionTimeoutMillis: parseInt(process.env.DB_CONN_TIMEOUT_MS || '5000', 10),
  };

  const rejectUnauthorized =
    process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false'
      ? process.env.NODE_ENV === 'production' && !/localhost|127\.0\.0\.1/.test(url)
        ? false
        : undefined
      : false;

  if (url.includes('sslmode=require') || process.env.DATABASE_SSL === 'true') {
    poolConfig.ssl = {
      rejectUnauthorized: rejectUnauthorized === undefined ? false : rejectUnauthorized,
    };
  } else if (process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === 'false') {
    poolConfig.ssl = { rejectUnauthorized: false };
  }

  return poolConfig;
}
