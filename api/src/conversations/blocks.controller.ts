import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  NotFoundException,
  Param,
  ParseUUIDPipe,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { AuthGuard } from '../auth/auth.guard';
import { DatabaseService } from '../database/database.service';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Vrai si l'un des deux utilisateurs a bloqué l'autre. */
export async function isBlockedBetween(db: DatabaseService, a: string, b: string): Promise<boolean> {
  const res = await db.query(
    `SELECT 1 FROM user_blocks
     WHERE (blocker_id = $1 AND blocked_id = $2) OR (blocker_id = $2 AND blocked_id = $1)
     LIMIT 1`,
    [a, b],
  );
  return res.rows.length > 0;
}

/** Blocage d'utilisateurs : GET /blocks, POST /blocks { userId }, DELETE /blocks/:userId. */
@Controller('blocks')
@UseGuards(AuthGuard)
export class BlocksController {
  constructor(private db: DatabaseService) {}

  @Get()
  async list(@Req() req: Request) {
    const res = await this.db.query(
      `SELECT b.blocked_id AS id, COALESCE(u.full_name, 'Utilisateur') AS name, b.created_at
       FROM user_blocks b JOIN users u ON u.id = b.blocked_id
       WHERE b.blocker_id = $1 ORDER BY b.created_at DESC`,
      [(req as any).user.id],
    );
    return res.rows;
  }

  @Post()
  @HttpCode(200)
  async block(@Body() body: any, @Req() req: Request) {
    const me = (req as any).user.id as string;
    const userId = typeof body?.userId === 'string' ? body.userId : '';
    if (!UUID_RE.test(userId)) throw new BadRequestException('userId invalide');
    if (userId === me) throw new BadRequestException('Vous ne pouvez pas vous bloquer vous-même');
    const exists = await this.db.query('SELECT 1 FROM users WHERE id = $1', [userId]);
    if (exists.rows.length === 0) throw new NotFoundException('Utilisateur introuvable');
    await this.db.query(
      'INSERT INTO user_blocks (blocker_id, blocked_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
      [me, userId],
    );
    return { blocked: true };
  }

  @Delete(':userId')
  async unblock(@Param('userId', new ParseUUIDPipe()) userId: string, @Req() req: Request) {
    await this.db.query('DELETE FROM user_blocks WHERE blocker_id = $1 AND blocked_id = $2', [
      (req as any).user.id,
      userId,
    ]);
    return { blocked: false };
  }
}
