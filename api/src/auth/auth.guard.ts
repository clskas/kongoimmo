import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, ForbiddenException, Optional } from '@nestjs/common';
import { AuthUser, verifyToken } from './jwt';
import { DatabaseService } from '../database/database.service';

export type { AuthUser };
export { signToken, getJwtSecret, verifyToken } from './jwt';

/**
 * Le JWT dure 365 jours : sans contrôle en base, un compte supprimé, suspendu
 * ou rétrogradé (ex. admin → seeker) garderait ses droits pendant un an.
 * On relit donc le statut et le rôle courant à chaque requête authentifiée.
 */
async function refreshUser(db: DatabaseService | undefined, user: AuthUser): Promise<AuthUser> {
  if (!db) return user;
  type Row = { role: string; phone: string | null; deleted_at: Date | null; suspended_at: Date | null };
  let row: Row | undefined;
  try {
    const res = await db.query<Row>('SELECT role, phone, deleted_at, suspended_at FROM users WHERE id = $1', [user.id]);
    row = res.rows[0];
  } catch (e: any) {
    // Migration 011 pas encore appliquée : on retombe sur le rôle seul.
    if (e?.code === '42703') {
      const res = await db.query<{ role: string; phone: string | null }>('SELECT role, phone FROM users WHERE id = $1', [user.id]);
      row = res.rows[0] ? { ...res.rows[0], deleted_at: null, suspended_at: null } : undefined;
    } else {
      throw e;
    }
  }
  if (!row || row.deleted_at) throw new UnauthorizedException('Compte introuvable ou supprimé');
  if (row.suspended_at) throw new ForbiddenException('Compte suspendu — contactez le support KongoImmo');
  // Rôle et téléphone toujours à jour (changement de rôle, numéro lié depuis un autre appareil)
  return { ...user, role: row.role, phone: row.phone };
}

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(@Optional() private db?: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Non authentifié');
    let user: AuthUser;
    try {
      user = verifyToken(header.slice(7));
    } catch {
      throw new UnauthorizedException('Token invalide');
    }
    request.user = await refreshUser(this.db, user);
    return true;
  }
}

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  constructor(@Optional() private db?: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      try {
        request.user = await refreshUser(this.db, verifyToken(header.slice(7)));
      } catch { /* accès anonyme */ }
    }
    return true;
  }
}
