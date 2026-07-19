import { Controller, Get } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Controller('exchange-rate')
export class ExchangeRateController {
  constructor(private db: DatabaseService) {}
  @Get()
  async get() {
    const result = await this.db.query(
      'SELECT rate, source, fetched_at FROM exchange_rates ORDER BY fetched_at DESC LIMIT 1'
    );
    const rate = result.rows[0]?.rate || 2800;
    return {
      from: 'USD',
      to: 'CDF',
      rate: parseFloat(rate),
      source: result.rows[0]?.source || 'BCC (mock)',
      fetchedAt: result.rows[0]?.fetched_at || new Date().toISOString(),
    };
  }
}
