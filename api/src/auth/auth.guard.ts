import { Injectable, CanActivate, ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { AuthUser, verifyToken } from './jwt';

export type { AuthUser };
export { signToken, getJwtSecret, verifyToken } from './jwt';

@Injectable()
export class AuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const header = request.headers.authorization;
    if (!header?.startsWith('Bearer ')) throw new UnauthorizedException('Non authentifié');
    try {
      request.user = verifyToken(header.slice(7));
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
        request.user = verifyToken(header.slice(7));
      } catch { /* ignore */ }
    }
    return true;
  }
}
