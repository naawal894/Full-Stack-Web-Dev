import {
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AuthGuard } from '@nestjs/passport';
import { IS_PUBLIC_KEY } from '../decorators/public.decorator';
import {
  appendPipelineTrace,
  PipelineRequest,
} from '../middleware/request-context.middleware';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  constructor(private readonly reflector: Reflector) {
    super();
  }

  canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<PipelineRequest>();
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      appendPipelineTrace(request, '2.Guard:JwtAuthGuard(public)');
      return true;
    }

    return super.canActivate(context);
  }

  handleRequest(err: any, user: any, info: any, context: ExecutionContext) {
    const request = context.switchToHttp().getRequest<PipelineRequest>();

    if (err || !user) {
      appendPipelineTrace(request, '2.Guard:JwtAuthGuard(rejected-401)');
      const message =
        info?.message || 'Authentication token is missing or invalid';
      throw new UnauthorizedException(message);
    }

    appendPipelineTrace(request, '2.Guard:JwtAuthGuard(authenticated)');
    return user;
  }
}
