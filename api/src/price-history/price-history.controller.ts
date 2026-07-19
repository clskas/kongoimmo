import { Controller, Get, Param } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Controller('price-history')
export class PriceHistoryController {
  constructor(private db: DatabaseService) {}
  @Get(':propertyId')
  async findAll(@Param('propertyId') propertyId: string) {
    const result = await this.db.query(
      `SELECT ph.*, u.full_name AS changed_by_name FROM price_history ph
       LEFT JOIN users u ON u.id = ph.changed_by
       WHERE ph.property_id = $1 ORDER BY ph.created_at DESC`,
      [propertyId]
    );
    return result.rows;
  }
}
