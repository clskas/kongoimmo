import { Controller, Get, Put, Body, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller('users')
export class UsersController {
  constructor(private db: DatabaseService) {}

  @Get('me')
  @UseGuards(AuthGuard)
  async getMe(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT id, phone, full_name, role, trust_level, avatar_initials, rating, review_count, created_at
       FROM users WHERE id = $1`,
      [(req as any).user.id]
    );
    if (result.rows.length === 0) return { error: 'Utilisateur introuvable' };
    return result.rows[0];
  }

  @Put('me')
  @UseGuards(AuthGuard)
  async updateMe(@Body() body: any, @Req() req: Request) {
    const { fullName, avatarInitials } = body;
    const result = await this.db.query(
      `UPDATE users SET full_name = COALESCE($1, full_name), avatar_initials = COALESCE($2, avatar_initials), updated_at = NOW()
       WHERE id = $3 RETURNING id, phone, full_name, role, trust_level, avatar_initials`,
      [fullName, avatarInitials, (req as any).user.id]
    );
    return result.rows[0];
  }
}
