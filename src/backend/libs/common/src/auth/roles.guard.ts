import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from './decorators';
import { AuthUser } from './jwt-payload.interface';
import { UserRole } from './user-role.enum';

/** Confere @Roles(...). ADMIN tem acesso a tudo. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;

    const roles = this.reflector.getAllAndOverride<UserRole[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles?.length) return true;

    const user: AuthUser | undefined = context.switchToHttp().getRequest().user;
    if (user && (user.role === UserRole.ADMIN || roles.includes(user.role))) return true;

    throw new ForbiddenException('Perfil sem permissão para este recurso');
  }
}
