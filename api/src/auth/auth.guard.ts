import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import jwt from 'jsonwebtoken';

export interface AuthUser {
  id: string;
  phone: string;
  role: string;
}

const JWT_SECRET = process.env.JWT_SECRET || 'kongoimmo-dev-secret';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Non authentifié');
    try {
      request.user = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser;
      return true;
    } catch {
      throw new UnauthorizedException('Token invalide');
    }
  }
}

@Injectable()
export class OptionalAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (header?.startsWith('Bearer ')) {
      try {
        request.user = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser;
      } catch { /* ignore */ }
    }
    return true;
  }
}

export function signToken(user: { id: string; phone: string; role: string }): string {
  // Session longue : l'utilisateur reste connecté jusqu'à déconnexion explicite
  // (territoire RDC / réseaux instables — évite re-SMS OTP fréquents)
  return jwt.sign(
    { id: user.id, userId: user.id, phone: user.phone, role: user.role },
    JWT_SECRET,
    { expiresIn: '365d' },
  );
}
