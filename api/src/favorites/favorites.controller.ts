import { Controller, Get, Post, Delete, Param, Body, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller('favorites')
@UseGuards(AuthGuard)
export class FavoritesController {
  constructor(private db: DatabaseService) {}

  @Get()
  async findAll(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT p.*, p.lat AS lat, p.lng AS lng,
        u.full_name AS owner_name, u.avatar_initials AS owner_initials, u.rating AS owner_rating
       FROM favorites f JOIN properties p ON p.id = f.property_id
       LEFT JOIN users u ON u.id = p.owner_id
       WHERE f.user_id = $1 ORDER BY f.created_at DESC`,
      [(req as any).user.id]
    );
    return result.rows.map((r: any) => ({
      id: r.id, title: r.title, description: r.description,
      propertyType: r.property_type, listingType: r.listing_type,
      commune: r.commune, priceUsd: parseFloat(r.price_usd),
      emoji: r.emoji, verificationBadge: r.verification_badge,
      owner: r.owner_name ? { id: r.owner_id, name: r.owner_name, initials: r.owner_initials, rating: r.owner_rating } : undefined,
    }));
  }

  @Post()
  async add(@Body() body: { propertyId: string }, @Req() req: Request) {
    try {
      await this.db.query(
        'INSERT INTO favorites (user_id, property_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
        [(req as any).user.id, body.propertyId]
      );
      return { message: 'Ajouté aux favoris' };
    } catch {
      return { error: 'Erreur favori' };
    }
  }

  @Delete(':propertyId')
  async remove(@Param('propertyId') propertyId: string, @Req() req: Request) {
    await this.db.query(
      'DELETE FROM favorites WHERE user_id = $1 AND property_id = $2',
      [(req as any).user.id, propertyId]
    );
    return { message: 'Retiré des favoris' };
  }
}
