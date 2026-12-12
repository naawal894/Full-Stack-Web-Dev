import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Response } from 'express';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { AUTH_STATUS_HEADER, PIPELINE_TRACE_HEADER } from '../constants';
import {
  appendPipelineTrace,
  PipelineRequest,
} from '../middleware/request-context.middleware';

function stripSensitiveFields(value: any): any {
  if (Array.isArray(value)) {
    return value.map((item) => stripSensitiveFields(item));
  }

  if (value !== null && typeof value === 'object' && !(value instanceof Date)) {
    const sanitized: Record<string, any> = {};
    for (const [key, val] of Object.entries(value)) {
      if (key === 'password') {
        continue;
      }
      sanitized[key] = stripSensitiveFields(val);
    }
    return sanitized;
  }

  return value;
}

@Injectable()
export class ResponseTransformInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const httpCtx = context.switchToHttp();
    const request = httpCtx.getRequest<PipelineRequest>();
    const response = httpCtx.getResponse<Response>();

    appendPipelineTrace(
      request,
      '5.Interceptor(Pre):ResponseTransformInterceptor',
    );

    return next.handle().pipe(
      map((data) => {
        appendPipelineTrace(
          request,
          '6.Interceptor(Post):ResponseTransformInterceptor',
        );

        response.setHeader(
          PIPELINE_TRACE_HEADER,
          (request.pipelineTrace || []).join(' -> '),
        );
        response.setHeader(
          AUTH_STATUS_HEADER,
          request.user ? 'authenticated' : 'public',
        );

        return stripSensitiveFields(data);
      }),
    );
  }
}
