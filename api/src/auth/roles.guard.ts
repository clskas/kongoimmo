import { Injectable, CanActivate, ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import jwt from 'jsonwebtoken';
import type { AuthUser } from './auth.guard';

const JWT_SECRET = process.env.JWT_SECRET || 'kongoimmo-dev-secret';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (!request.user) {
      const header = request.headers.authorization;
      if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Non authentifié');
      try {
        request.user = jwt.verify(header.slice(7), JWT_SECRET) as AuthUser;
      } catch {
        throw new UnauthorizedException('Token invalide');
      }
    }
    if (request.user?.role !== 'admin') {
      throw new ForbiddenException('Accès administrateur requis');
    }
    return true;
  }
}

