import { Controller, Get, Post, Put, Delete, Param, Body, Query, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { Request } from 'express';
import { AdminGuard } from '../auth/roles.guard';
import { DatabaseService } from '../database/database.service';

@Controller('advertisements')
export class AdvertisementsController {
  constructor(private db: DatabaseService) {}

  @Get()
  async findAll(@Query('position') position: string) {
    const conditions = ["status = 'active'", "(end_date IS NULL OR end_date >= NOW())", "start_date <= NOW()"];
    const params: unknown[] = [];
    let idx = 1;
    if (position) { conditions.push(`position = $${idx++}`); params.push(position); }
    const result = await this.db.query(
      `SELECT * FROM advertisements WHERE ${conditions.join(' AND ')} ORDER BY sort_order`,
      params
    );
    return result.rows;
  }

  @Get('all')
  @UseGuards(AdminGuard)
  async findAllAdmin() {
    const result = await this.db.query('SELECT * FROM advertisements ORDER BY sort_order');
    return result.rows;
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const result = await this.db.query('SELECT * FROM advertisements WHERE id = $1', [id]);
    if (result.rows.length === 0) return { error: 'Publicité introuvable' };
    return result.rows[0];
  }

  @Post()
  @UseGuards(AdminGuard)
  async create(@Body() body: any, @Req() req: Request) {
    const { title, imageUrl, linkUrl, position, sortOrder } = body;
    if (!title || !imageUrl) throw new BadRequestException('title et imageUrl requis');
    const result = await this.db.query(
      `INSERT INTO advertisements (title, image_url, link_url, position, sort_order, status, created_by)
       VALUES ($1, $2, $3, $4, $5, 'active', $6) RETURNING *`,
      [title, imageUrl, linkUrl || null, position || 'home_banner', sortOrder || 0, (req as any).user.id]
    );
    return result.rows[0];
  }

  @Put(':id')
  @UseGuards(AdminGuard)
  async update(@Param('id') id: string, @Body() body: any) {
    const { title, imageUrl, linkUrl, position, sortOrder, status } = body;
    const result = await this.db.query(
      `UPDATE advertisements SET title = COALESCE($1, title), image_url = COALESCE($2, image_url),
        link_url = COALESCE($3, link_url), position = COALESCE($4, position),
        sort_order = COALESCE($5, sort_order), status = COALESCE($6, status), updated_at = NOW()
       WHERE id = $7 RETURNING *`,
      [title, imageUrl, linkUrl, position, sortOrder, status, id]
    );
    if (result.rows.length === 0) return { error: 'Publicité introuvable' };
    return result.rows[0];
  }

  @Delete(':id')
  @UseGuards(AdminGuard)
  async remove(@Param('id') id: string) {
    const check = await this.db.query('SELECT id FROM advertisements WHERE id = $1', [id]);
    if (check.rows.length === 0) return { error: 'Publicité introuvable' };
    await this.db.query('DELETE FROM advertisements WHERE id = $1', [id]);
    return { ok: true };
  }
}
