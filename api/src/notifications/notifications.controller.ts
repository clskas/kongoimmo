import { Controller, Get, Put, Param, Req, UseGuards } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

@Controller('notifications')
@UseGuards(AuthGuard)
export class NotificationsController {
  constructor(private db: DatabaseService) {}

  @Get()
  async findAll(@Req() req: Request) {
    const result = await this.db.query(
      `SELECT id, type, title, body, link_url, is_read, created_at FROM notifications
       WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50`,
      [(req as any).user.id]
    );
    const unread = await this.db.query(
      'SELECT COUNT(*)::int AS count FROM notifications WHERE user_id = $1 AND is_read = false',
      [(req as any).user.id]
    );
    return { notifications: result.rows, unreadCount: unread.rows[0].count };
  }

  @Put(':id/read')
  async markRead(@Param('id') id: string, @Req() req: Request) {
    await this.db.query(
      'UPDATE notifications SET is_read = true WHERE id = $1 AND user_id = $2',
      [id, (req as any).user.id]
    );
    return { ok: true };
  }

  @Put('read-all')
  async markAllRead(@Req() req: Request) {
    await this.db.query(
      'UPDATE notifications SET is_read = true WHERE user_id = $1 AND is_read = false',
      [(req as any).user.id]
    );
    return { ok: true };
  }
}
