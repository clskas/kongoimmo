import {
  Controller, Get, Post, Delete, Param, Body, Req, UseGuards,
  NotFoundException, ForbiddenException, BadRequestException,
} from '@nestjs/common';
import { Request } from 'express';
import { unlink } from 'fs/promises';
import { join } from 'path';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller()
export class PropertyImagesController {
  constructor(private db: DatabaseService) {}

  @Get('properties/:propertyId/images')
  async findAll(@Param('propertyId') propertyId: string) {
    const result = await this.db.query(
      `SELECT id, url, media_type, mime_type, duration_seconds, file_size_bytes,
              thumbnail_url, sort_order, created_at
       FROM property_images
       WHERE property_id = $1
       ORDER BY sort_order, created_at`,
      [propertyId],
    );
    return result.rows;
  }

  @Post('properties/:propertyId/images')
  @UseGuards(AuthGuard)
  async create(@Param('propertyId') propertyId: string, @Body() body: any, @Req() req: Request) {
    await this.assertOwner(propertyId, req);
    const { url, sortOrder, mediaType, mimeType, durationSeconds, thumbnailUrl } = body;
    if (!url || typeof url !== 'string') throw new BadRequestException('url requis');
    const type = mediaType === 'video' ? 'video' : 'image';
    const result = await this.db.query(
      `INSERT INTO property_images
        (property_id, url, media_type, mime_type, duration_seconds, thumbnail_url, sort_order)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        propertyId,
        url,
        type,
        mimeType || null,
        durationSeconds ?? null,
        thumbnailUrl || null,
        sortOrder || 0,
      ],
    );
    return result.rows[0];
  }

  @Delete('properties/:propertyId/images/:imageId')
  @UseGuards(AuthGuard)
  async remove(
    @Param('propertyId') propertyId: string,
    @Param('imageId') imageId: string,
    @Req() req: Request,
  ) {
    await this.assertOwner(propertyId, req);
    const existing = await this.db.query(
      'SELECT id, url FROM property_images WHERE id = $1 AND property_id = $2',
      [imageId, propertyId],
    );
    if (existing.rows.length === 0) throw new NotFoundException('Média introuvable');

    await this.db.query('DELETE FROM property_images WHERE id = $1', [imageId]);

    const url: string = existing.rows[0].url;
    if (url.startsWith('/uploads/')) {
      const filename = url.replace('/uploads/', '');
      try {
        await unlink(join(__dirname, '../../uploads', filename));
      } catch {
        /* fichier déjà absent */
      }
    }
    return { ok: true };
  }

  private async assertOwner(propertyId: string, req: Request) {
    const check = await this.db.query('SELECT owner_id FROM properties WHERE id = $1', [propertyId]);
    if (check.rows.length === 0) throw new NotFoundException('Bien introuvable');
    const user = (req as any).user;
    if (check.rows[0].owner_id !== user.id && user.role !== 'admin') {
      throw new ForbiddenException('Non autorisé');
    }
  }
}
