import { Controller, Get, Param, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { OptionalAuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
import { randomBytes } from 'crypto';

@Controller()
export class ShareController {
  constructor(private db: DatabaseService) {}

  @Get('share/:slug')
  async getBySlug(@Param('slug') slug: string) {
    const result = await this.db.query(
      `SELECT sl.*, p.title, p.commune, p.price_usd, p.emoji, p.property_type, p.listing_type,
              u.full_name AS owner_name
       FROM share_links sl
       JOIN properties p ON p.id = sl.property_id
       JOIN users u ON u.id = p.owner_id
       WHERE sl.slug = $1`,
      [slug]
    );
    if (result.rows.length === 0) return { error: 'Lien introuvable' };
    await this.db.query('UPDATE share_links SET click_count = click_count + 1 WHERE slug = $1', [slug]);
    return result.rows[0];
  }

  @Get('share/property/:propertyId')
  @UseGuards(OptionalAuthGuard)
  async createOrGet(@Param('propertyId') propertyId: string, @Req() req: Request) {
    const existing = await this.db.query('SELECT * FROM share_links WHERE property_id = $1', [propertyId]);
    if (existing.rows.length > 0) return existing.rows[0];
    const userId = (req as any).user?.id;
    const slug = randomBytes(6).toString('base64url').slice(0, 10);
    const result = await this.db.query(
      'INSERT INTO share_links (property_id, user_id, slug) VALUES ($1, $2, $3) RETURNING *',
      [propertyId, userId || null, slug]
    );
    return result.rows[0];
  }
}
