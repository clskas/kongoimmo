import { Controller, Get, Param } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';

@Controller('commune-info')
export class CommuneInfoController {
  constructor(private db: DatabaseService) {}
  @Get()
  async findAll() {
    const result = await this.db.query('SELECT * FROM commune_info ORDER BY commune');
    return result.rows;
  }
  @Get(':commune')
  async findOne(@Param('commune') commune: string) {
    const result = await this.db.query('SELECT * FROM commune_info WHERE commune = $1', [commune]);
    return result.rows[0] || { error: 'Commune introuvable' };
  }
}
