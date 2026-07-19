import { Controller, Get, Post, Delete, Param, Body, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller('documents')
export class DocumentsController {
  constructor(private db: DatabaseService) {}
  @Get()
  @UseGuards(AuthGuard)
  async findAll(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT * FROM app_documents WHERE user_id = $1 ORDER BY created_at DESC`,
      [(req as any).user.id]
    );
    return result.rows;
  }
  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any, @Req() req: Request) {
    const { title, docType, fileUrl, propertyId, notes } = body;
    const result = await this.db.query(
      `INSERT INTO app_documents (user_id, title, doc_type, file_url, property_id, notes)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [(req as any).user.id, title, docType, fileUrl, propertyId || null, notes || null]
    );
    return result.rows[0];
  }
  @Delete(':id')
  @UseGuards(AuthGuard)
  async remove(@Param('id') id: string, @Req() req: Request) {
    const result = await this.db.query(
      'DELETE FROM app_documents WHERE id = $1 AND user_id = $2 RETURNING id',
      [id, (req as any).user.id]
    );
    if (result.rows.length === 0) return { error: 'Document introuvable' };
    return { ok: true };
  }
}
