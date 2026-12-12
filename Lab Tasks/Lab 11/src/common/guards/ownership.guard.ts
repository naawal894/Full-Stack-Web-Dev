import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../constants';
import { OWNERSHIP_PARAM_KEY } from '../decorators/ownership.decorator';
import {
  appendPipelineTrace,
  PipelineRequest,
} from '../middleware/request-context.middleware';

@Injectable()
export class OwnershipGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const paramName = this.reflector.getAllAndOverride<string>(
      OWNERSHIP_PARAM_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!paramName) {
      return true;
    }

    const request = context.switchToHttp().getRequest<PipelineRequest>();
    const currentUser = request.user;

    if (!currentUser) {
      appendPipelineTrace(request, '3b.Guard:OwnershipGuard(rejected-no-user)');
      throw new ForbiddenException('Access denied: User not authenticated');
    }

    const rawParam = request.params?.[paramName];
    if (rawParam === undefined) {
      return true;
    }

    const targetId = Number(rawParam);
    // Let route-level ParseIntPipe handle malformed non-integer params with 400
    if (Number.isNaN(targetId)) {
      return true;
    }

    if (
      currentUser.role !== Role.ADMIN &&
      Number(currentUser.userId) !== targetId
    ) {
      appendPipelineTrace(request, '3b.Guard:OwnershipGuard(rejected-403)');
      throw new ForbiddenException(
        `Access denied: You can only access your own resource (Your ID: ${currentUser.userId}, Requested ID: ${targetId})`,
      );
    }

    appendPipelineTrace(request, '3b.Guard:OwnershipGuard(verified)');
    return true;
  }
}
