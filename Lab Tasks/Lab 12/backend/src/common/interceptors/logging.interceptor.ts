import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Response } from 'express';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { RESPONSE_TIME_HEADER } from '../constants';
import {
  appendPipelineTrace,
  PipelineRequest,
} from '../middleware/request-context.middleware';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTPPipeline');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const httpCtx = context.switchToHttp();
    const request = httpCtx.getRequest<PipelineRequest>();
    const response = httpCtx.getResponse<Response>();

    const startTime = request.requestStartTime || Date.now();
    appendPipelineTrace(request, '4.Interceptor(Pre):LoggingInterceptor');

    return next.handle().pipe(
      tap(() => {
        const durationMs = Date.now() - startTime;
        response.setHeader(RESPONSE_TIME_HEADER, `${durationMs}ms`);

        const actor = request.user
          ? `${request.user.role}:${request.user.userId}`
          : 'anonymous';

        if (process.env.NODE_ENV !== 'test') {
          this.logger.log(
            `[${request.requestId || 'no-id'}] ${request.method} ${request.originalUrl} -> ${response.statusCode} (${durationMs}ms) [${actor}]`,
          );
        }
      }),
    );
  }
}
