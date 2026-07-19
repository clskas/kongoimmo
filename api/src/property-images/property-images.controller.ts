import { Controller, Get, Post, Param, Body, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller()
export class PropertyImagesController {
  constructor(private db: DatabaseService) {}

  @Get('properties/:propertyId/images')
  async findAll(@Param('propertyId') propertyId: string) {
    const result = await this.db.query(
      'SELECT id, url, sort_order FROM property_images WHERE property_id = $1 ORDER BY sort_order',
      [propertyId]
    );
    return result.rows;
  }

  @Post('properties/:propertyId/images')
  @UseGuards(AuthGuard)
  async create(@Param('propertyId') propertyId: string, @Body() body: any, @Req() req: Request) {
    const check = await this.db.query('SELECT owner_id FROM properties WHERE id = $1', [propertyId]);
    if (check.rows.length === 0) return { error: 'Bien introuvable' };
    if (check.rows[0].owner_id !== (req as any).user.id && (req as any).user.role !== 'admin')
      return { error: 'Non autorisé' };
    const { url, sortOrder } = body;
    const result = await this.db.query(
      'INSERT INTO property_images (property_id, url, sort_order) VALUES ($1, $2, $3) RETURNING *',
      [propertyId, url, sortOrder || 0]
    );
    return result.rows[0];
  }
}
