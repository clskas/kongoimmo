import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import pg from 'pg';

function buildPoolConfig(): pg.PoolConfig {
  const connectionString =
    process.env.DATABASE_URL || 'postgresql://kongoimmo:kongoimmo_dev@127.0.0.1:5436/kongoimmo';

  const poolConfig: pg.PoolConfig = {
    connectionString,
    max: parseInt(process.env.DB_POOL_MAX || '20', 10),
    min: parseInt(process.env.DB_POOL_MIN || '2', 10),
    idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT_MS || '30000', 10),
    connectionTimeoutMillis: parseInt(process.env.DB_CONN_TIMEOUT_MS || '5000', 10),
  };

  // SmarterASP / hébergeurs : certificats souvent non vérifiables en full-chain
  const rejectUnauthorized = process.env.DATABASE_SSL_REJECT_UNAUTHORIZED !== 'false'
    ? process.env.NODE_ENV === 'production' && !/localhost|127\.0\.0\.1/.test(connectionString)
      ? false // défaut soft-SSL pour Postgres managés type SmarterASP
      : undefined
    : false;

  if (connectionString.includes('sslmode=require') || process.env.DATABASE_SSL === 'true') {
    poolConfig.ssl = {
      rejectUnauthorized: rejectUnauthorized === undefined ? false : rejectUnauthorized,
    };
  } else if (process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === 'false') {
    poolConfig.ssl = { rejectUnauthorized: false };
  }

  return poolConfig;
}

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: pg.Pool;

  constructor() {
    this.pool = new pg.Pool(buildPoolConfig());
  }

  onModuleInit() {
    this.pool.on('error', (err) => {
      console.error('Erreur pool PostgreSQL:', err);
    });
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  async query<T extends pg.QueryResultRow = pg.QueryResultRow>(
    text: string,
    params?: unknown[],
  ): Promise<pg.QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  async getClient(): Promise<pg.PoolClient> {
    return this.pool.connect();
  }

  /** Ping DB pour /health */
  async ping(): Promise<boolean> {
    try {
      await this.pool.query('SELECT 1');
      return true;
    } catch {
      return false;
    }
  }
}
