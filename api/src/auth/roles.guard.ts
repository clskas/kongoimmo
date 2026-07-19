import { Injectable, CanActivate, ExecutionContext, ForbiddenException, UnauthorizedException } from '@nestjs/common';
import type { AuthUser } from './auth.guard';
import { verifyToken } from './jwt';

@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    if (!request.user) {
      const header = request.headers.authorization;
      if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Non authentifié');
      try {
        request.user = verifyToken(header.slice(7)) as AuthUser;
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
