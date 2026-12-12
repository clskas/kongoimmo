import { Controller, Get, Post, Delete, Param, Body, Req, UseGuards, ForbiddenException, NotFoundException } from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';
import { NotificationsService } from '../notifications/notifications.service';
import { SocketGateway } from '../socket/socket.gateway';
import { isBlockedBetween } from './blocks.controller';

const BLOCKED_MESSAGE = 'Vous ne pouvez pas échanger avec cet utilisateur';

@Controller('conversations')
@UseGuards(AuthGuard)
export class ConversationsController {
  constructor(
    private db: DatabaseService,
    private notif: NotificationsService,
    private socketGateway: SocketGateway,
  ) {}

  @Get()
  async findAll(@Req() req: Request) {
    const userId = (req as any).user.id;
    const result = await this.db.query(
      `SELECT c.*,
        p.title AS property_title,
        p.emoji AS property_emoji,
        other.id AS other_user_id,
        COALESCE(other.full_name, other.phone) AS other_user_name,
        COALESCE(other.avatar_initials, LEFT(COALESCE(other.full_name, other.phone, '?'), 2)) AS other_user_initials,
        (SELECT body FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message,
        (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1) AS last_message_at,
        EXISTS (SELECT 1 FROM user_blocks WHERE blocker_id = $1 AND blocked_id = other.id) AS blocked_by_me,
        EXISTS (SELECT 1 FROM user_blocks WHERE blocker_id = other.id AND blocked_id = $1) AS blocked_me
       FROM conversations c
       JOIN conversation_participants cp ON cp.conversation_id = c.id AND cp.user_id = $1
       LEFT JOIN properties p ON p.id = c.property_id
       LEFT JOIN LATERAL (
         SELECT u.id, u.full_name, u.phone, u.avatar_initials
         FROM conversation_participants cp2
         JOIN users u ON u.id = cp2.user_id
         WHERE cp2.conversation_id = c.id AND cp2.user_id != $1
         LIMIT 1
       ) other ON true
       ORDER BY COALESCE(
         (SELECT created_at FROM messages WHERE conversation_id = c.id ORDER BY created_at DESC LIMIT 1),
         c.updated_at
       ) DESC`,
      [userId],
    );
    return result.rows.map((row) => ({
      ...row,
      participants: row.other_user_id
        ? [
            {
              id: row.other_user_id,
              full_name: row.other_user_name,
              name: row.other_user_name,
              avatar_initials: row.other_user_initials,
            },
          ]
        : [],
      last_message:
        row.last_message != null
          ? { body: row.last_message, created_at: row.last_message_at }
          : null,
    }));
  }

  @Post()
  async create(@Body() body: any, @Req() req: Request) {
    const { propertyId, recipientId } = body;
    if (!recipientId) return { error: 'recipientId requis' };
    const userCheck = await this.db.query('SELECT id FROM users WHERE id = $1', [recipientId]);
    if (userCheck.rows.length === 0) return { error: 'Destinataire introuvable' };
    if (await isBlockedBetween(this.db, (req as any).user.id, recipientId)) {
      throw new ForbiddenException(BLOCKED_MESSAGE);
    }
    if (propertyId) {
      const propCheck = await this.db.query('SELECT id FROM properties WHERE id = $1', [propertyId]);
      if (propCheck.rows.length === 0) return { error: 'Bien introuvable' };
    }
    const conv = await this.db.query(
      'INSERT INTO conversations (property_id) VALUES ($1) RETURNING *', [propertyId || null]
    );
    const convId = conv.rows[0].id;
    await this.db.query(
      'INSERT INTO conversation_participants (conversation_id, user_id) VALUES ($1, $2), ($1, $3)',
      [convId, (req as any).user.id, recipientId]
    );
    return conv.rows[0];
  }

  /** Détail d'une conversation : interlocuteur et état du blocage (pour le menu Bloquer / Débloquer). */
  @Get(':id')
  async findOne(@Param('id') id: string, @Req() req: Request) {
    const me = (req as any).user.id as string;
    if (!(await this.isParticipant(id, me))) throw new NotFoundException('Conversation introuvable');
    const res = await this.db.query(
      `SELECT c.id, c.property_id, p.title AS property_title,
              other.id AS other_user_id,
              COALESCE(other.full_name, 'Utilisateur') AS other_user_name,
              EXISTS (SELECT 1 FROM user_blocks WHERE blocker_id = $2 AND blocked_id = other.id) AS blocked_by_me,
              EXISTS (SELECT 1 FROM user_blocks WHERE blocker_id = other.id AND blocked_id = $2) AS blocked_me
       FROM conversations c
       LEFT JOIN properties p ON p.id = c.property_id
       LEFT JOIN LATERAL (
         SELECT u.id, u.full_name FROM conversation_participants cp2
         JOIN users u ON u.id = cp2.user_id
         WHERE cp2.conversation_id = c.id AND cp2.user_id != $2
         LIMIT 1
       ) other ON true
       WHERE c.id = $1`,
      [id, me],
    );
    return res.rows[0];
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @Req() req: Request) {
    if (!(await this.isParticipant(id, (req as any).user.id)))
      return { error: 'Non autorisé' };
    await this.db.query(
      'DELETE FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
      [id, (req as any).user.id]
    );
    return { ok: true };
  }

  @Get(':id/messages')
  async getMessages(@Param('id') id: string, @Req() req: Request) {
    if (!(await this.isParticipant(id, (req as any).user.id)))
      return { error: 'Non autorisé' };
    const result = await this.db.query(
      `SELECT m.id, m.conversation_id, m.sender_id, m.body, m.created_at,
              u.full_name AS sender_name
       FROM messages m
       LEFT JOIN users u ON u.id = m.sender_id
       WHERE m.conversation_id = $1 ORDER BY m.created_at ASC`,
      [id]
    );
    return result.rows;
  }

  @Post(':id/messages')
  async sendMessage(@Param('id') id: string, @Body() body: any, @Req() req: Request) {
    if (!(await this.isParticipant(id, (req as any).user.id)))
      return { error: 'Non autorisé' };
    if (!body.body) return { error: 'Message requis' };

    const others = await this.db.query(
      'SELECT user_id FROM conversation_participants WHERE conversation_id = $1 AND user_id != $2',
      [id, (req as any).user.id],
    );
    for (const o of others.rows) {
      if (await isBlockedBetween(this.db, (req as any).user.id, o.user_id)) {
        throw new ForbiddenException(BLOCKED_MESSAGE);
      }
    }

    const result = await this.db.query(
      'INSERT INTO messages (conversation_id, sender_id, body) VALUES ($1, $2, $3) RETURNING *',
      [id, (req as any).user.id, body.body]
    );
    await this.db.query('UPDATE conversations SET updated_at = NOW() WHERE id = $1', [id]);

    const message = result.rows[0];
    const senderResult = await this.db.query('SELECT full_name FROM users WHERE id = $1', [(req as any).user.id]);
    const name = senderResult.rows[0]?.full_name || 'Quelqu\'un';

    const participants = await this.db.query(
      'SELECT user_id FROM conversation_participants WHERE conversation_id = $1 AND user_id != $2',
      [id, (req as any).user.id]
    );

    for (const p of participants.rows) {
      try {
        await this.notif.create(p.user_id, 'new_message', `Nouveau message de ${name}`, body.body, `/messagerie/${id}`);
      } catch {
        /* notifications non bloquantes */
      }
    }

    try {
      if (this.socketGateway) {
        this.socketGateway.sendToRoom(`conv:${id}`, 'message:new', {
          ...message, sender_name: name, conversation_id: id,
        });
        for (const p of participants.rows) {
          this.socketGateway.sendToRoom(`user:${p.user_id}`, 'conversation:updated', { conversation_id: id });
        }
      }
    } catch {
      /* socket non bloquant */
    }
    return message;
  }

  @Delete(':id/messages/:messageId')
  async deleteMessage(@Param('id') id: string, @Param('messageId') messageId: string, @Req() req: Request) {
    if (!(await this.isParticipant(id, (req as any).user.id)))
      return { error: 'Non autorisé' };
    const msg = await this.db.query(
      'DELETE FROM messages WHERE id = $1 AND sender_id = $2 AND conversation_id = $3 RETURNING id',
      [messageId, (req as any).user.id, id]
    );
    if (msg.rows.length === 0) return { error: 'Message introuvable' };
    if (this.socketGateway) {
      this.socketGateway.sendToRoom(`conv:${id}`, 'message:deleted', { id: messageId });
    }
    return { ok: true };
  }

  private async isParticipant(conversationId: string, userId: string): Promise<boolean> {
    const check = await this.db.query(
      'SELECT 1 FROM conversation_participants WHERE conversation_id = $1 AND user_id = $2',
      [conversationId, userId]
    );
    return check.rows.length > 0;
  }
}
