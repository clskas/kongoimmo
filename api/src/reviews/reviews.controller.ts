import { Controller, Get, Post, Put, Delete, Param, Body, Req, UseGuards, BadRequestException } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller('reviews')
export class ReviewsController {
  constructor(private db: DatabaseService) {}

  @Get('user/:userId')
  async getForUser(@Param('userId') userId: string) {
    const result = await this.db.query(
      `SELECT r.*, u.full_name AS reviewer_name FROM reviews r
       JOIN users u ON u.id = r.reviewer_id WHERE r.reviewee_id = $1 ORDER BY r.created_at DESC`,
      [userId]
    );
    return result.rows;
  }

  @Post()
  @UseGuards(AuthGuard)
  async create(@Body() body: any, @Req() req: Request) {
    const { revieweeId, propertyId, rating, comment } = body;
    const ratingNum = Number(rating);
    if (!Number.isInteger(ratingNum) || ratingNum < 1 || ratingNum > 5) {
      throw new BadRequestException('rating invalide (1-5)');
    }
    const result = await this.db.query(
      `INSERT INTO reviews (reviewer_id, reviewee_id, property_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [(req as any).user.id, revieweeId, propertyId || null, ratingNum, comment || null]
    );
    await this.db.query(
      `UPDATE users SET rating = (SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE reviewee_id = $1),
        review_count = (SELECT COUNT(*) FROM reviews WHERE reviewee_id = $1) WHERE id = $1`,
      [revieweeId]
    );
    return result.rows[0];
  }

  @Put(':id')
  @UseGuards(AuthGuard)
  async update(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    const check = await this.db.query(
      'SELECT reviewee_id FROM reviews WHERE id = $1 AND reviewer_id = $2',
      [id, (req as any).user.id]
    );
    if (check.rows.length === 0) return { error: 'Avis introuvable' };
    const { rating, comment } = body;
    const result = await this.db.query(
      `UPDATE reviews SET rating = COALESCE($1, rating), comment = COALESCE($2, comment) WHERE id = $3 RETURNING *`,
      [rating, comment, id]
    );
    await this.db.query(
      `UPDATE users SET rating = (SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE reviewee_id = $1),
        review_count = (SELECT COUNT(*) FROM reviews WHERE reviewee_id = $1) WHERE id = $1`,
      [check.rows[0].reviewee_id]
    );
    return result.rows[0];
  }

  @Delete(':id')
  @UseGuards(AuthGuard)
  async remove(@Param('id') id: string, @Req() req: Request) {
    const check = await this.db.query(
      'SELECT reviewee_id FROM reviews WHERE id = $1 AND reviewer_id = $2',
      [id, (req as any).user.id]
    );
    if (check.rows.length === 0) return { error: 'Avis introuvable' };
    await this.db.query('DELETE FROM reviews WHERE id = $1', [id]);
    await this.db.query(
      `UPDATE users SET rating = COALESCE((SELECT ROUND(AVG(rating)::numeric, 1) FROM reviews WHERE reviewee_id = $1), 0),
        review_count = (SELECT COUNT(*) FROM reviews WHERE reviewee_id = $1) WHERE id = $1`,
      [check.rows[0].reviewee_id]
    );
    return { ok: true };
  }
}
