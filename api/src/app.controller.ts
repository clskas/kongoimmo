import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { DatabaseService } from './database/database.service';

@Controller()
export class AppController {
  constructor(private db: DatabaseService) {}

  @Get('health')
  async health() {
    const dbOk = await this.db.ping();
    if (!dbOk) {
      throw new ServiceUnavailableException({
        status: 'degraded',
        service: 'kongoimmo-api',
        database: 'down',
      });
    }
    return { status: 'ok', service: 'kongoimmo-api', database: 'up' };
  }
}
