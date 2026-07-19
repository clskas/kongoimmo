import { Controller, Get, Post, Put, Param, Body, Query, Req, UseGuards, BadRequestException, ForbiddenException } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

const VALID_REASONS = ['fake_listing', 'scam', 'wrong_info', 'duplicate', 'other'];

@Controller('reports')
export class ReportsController {
  constructor(private db: DatabaseService) {}

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any, @Req() req: Request) {
    const { propertyId, reportedUserId, reason, description } = body;
    if (!reason || !VALID_REASONS.includes(reason)) {
      throw new BadRequestException('reason invalide');
    }
    const result = await this.db.query(
      `INSERT INTO reports (reporter_id, property_id, reported_user_id, reason, description)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [(req as any).user.id, propertyId || null, reportedUserId || null, reason, description || null]
    );
    return { report: result.rows[0], message: 'Signalement créé' };
  }

  @Get()
  @UseGuards(AuthGuard)
  async findAll(@Query('status') status: string, @Req() req: Request) {
    if ((req as any).user.role !== 'admin') return [];
    const hasFilter = status && ['open', 'investigating', 'resolved', 'dismissed'].includes(status);
    const result = await this.db.query(
      `SELECT r.*, rep.full_name AS reporter_name FROM reports r
       JOIN users rep ON rep.id = r.reporter_id
       ${hasFilter ? 'WHERE r.status = $1' : ''}
       ORDER BY r.created_at DESC`,
      hasFilter ? [status] : []
    );
    return result.rows;
  }

  @Put(':id/status')
  @UseGuards(AuthGuard)
  async updateStatus(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    if ((req as any).user.role !== 'admin') throw new ForbiddenException('Non autorisé');
    const { status } = body;
    const result = await this.db.query(
      'UPDATE reports SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, id]
    );
    return result.rows[0];
  }
}
