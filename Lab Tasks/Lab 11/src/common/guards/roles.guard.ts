import {
  Injectable,
  CanActivate,
  ExecutionContext,
  ForbiddenException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../constants';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import {
  appendPipelineTrace,
  PipelineRequest,
} from '../middleware/request-context.middleware';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<PipelineRequest>();
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      appendPipelineTrace(request, '3.Guard:RolesGuard(public)');
      return true;
    }

    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (!requiredRoles || requiredRoles.length === 0) {
      appendPipelineTrace(request, '3.Guard:RolesGuard(any-authenticated)');
      return true;
    }

    const { user } = request;
    if (!user) {
      appendPipelineTrace(request, '3.Guard:RolesGuard(rejected-no-user)');
      throw new ForbiddenException('Access denied: User not authenticated');
    }

    if (!user.role || !requiredRoles.includes(user.role)) {
      appendPipelineTrace(request, '3.Guard:RolesGuard(rejected-403)');
      throw new ForbiddenException(
        `Access denied: Required role(s) [${requiredRoles.join(', ')}], but your role is [${user.role || 'none'}]`,
      );
    }

    appendPipelineTrace(request, `3.Guard:RolesGuard(${user.role})`);
    return true;
  }
}
