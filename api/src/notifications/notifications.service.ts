import { Injectable } from '@nestjs/common';
import { DatabaseService } from '../database/database.service';
import { SocketGateway } from '../socket/socket.gateway';

@Injectable()
export class NotificationsService {
  constructor(
    private db: DatabaseService,
    private socketGateway: SocketGateway,
  ) {}

  async create(userId: string, type: string, title: string, body?: string, linkUrl?: string) {
    const result = await this.db.query(
      `INSERT INTO notifications (user_id, type, title, body, link_url)
       VALUES ($1, $2, $3, $4, $5) RETURNING id, created_at`,
      [userId, type, title, body || null, linkUrl || null]
    );
    this.socketGateway.sendToRoom(`user:${userId}`, 'notification:new', {
      id: result.rows[0].id, type, title, body: body || null,
      link_url: linkUrl || null, is_read: false, created_at: result.rows[0].created_at,
    });
  }
}
