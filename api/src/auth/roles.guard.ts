import { Injectable, CanActivate, ExecutionContext, ForbiddenException, Optional } from '@nestjs/common';
import { AuthGuard } from './auth.guard';
import { DatabaseService } from '../database/database.service';

@Injectable()
export class AdminGuard implements CanActivate {
  constructor(@Optional() private db?: DatabaseService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest();
    // Utilisé seul (sans AuthGuard) : on applique la même vérification (token + statut en base).
    if (!request.user) {
      await new AuthGuard(this.db).canActivate(context);
    }
    if (request.user?.role !== 'admin') {
      throw new ForbiddenException('Accès administrateur requis');
    }
    return true;
  }
}
