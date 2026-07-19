import { Injectable, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import pg from 'pg';

@Injectable()
export class DatabaseService implements OnModuleInit, OnModuleDestroy {
  private pool: pg.Pool;

  constructor() {
    const poolConfig: pg.PoolConfig = {
      connectionString:
        process.env.DATABASE_URL || 'postgresql://kongoimmo:kongoimmo_dev@127.0.0.1:5436/kongoimmo',
      max: parseInt(process.env.DB_POOL_MAX || '20', 10),
      min: parseInt(process.env.DB_POOL_MIN || '2', 10),
      idleTimeoutMillis: parseInt(process.env.DB_IDLE_TIMEOUT_MS || '30000', 10),
      connectionTimeoutMillis: parseInt(process.env.DB_CONN_TIMEOUT_MS || '5000', 10),
    };
    this.pool = new pg.Pool(poolConfig);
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
    params?: unknown[]
  ): Promise<pg.QueryResult<T>> {
    return this.pool.query<T>(text, params);
  }

  async getClient(): Promise<pg.PoolClient> {
    return this.pool.connect();
  }
}
