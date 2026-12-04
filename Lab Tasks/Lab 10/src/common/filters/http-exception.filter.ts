import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { Response } from 'express';
import {
  PIPELINE_TRACE_HEADER,
  REQUEST_ID_HEADER,
  RESPONSE_TIME_HEADER,
} from '../constants';
import {
  appendPipelineTrace,
  PipelineRequest,
} from '../middleware/request-context.middleware';

@Catch()
export class AllExceptionsFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost): void {
    const ctx = host.switchToHttp();
    const request = ctx.getRequest<PipelineRequest>();
    const response = ctx.getResponse<Response>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const rawResponse =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Internal server error';

    appendPipelineTrace(request, `ExceptionFilter:${status}`);

    const durationMs = request.requestStartTime
      ? Date.now() - request.requestStartTime
      : 0;

    if (request.requestId) {
      response.setHeader(REQUEST_ID_HEADER, request.requestId);
    }
    response.setHeader(RESPONSE_TIME_HEADER, `${durationMs}ms`);
    response.setHeader(
      PIPELINE_TRACE_HEADER,
      (request.pipelineTrace || []).join(' -> '),
    );

    let message: string | string[] = 'An error occurred';
    let errorName = HttpStatus[status] || 'Error';

    if (typeof rawResponse === 'string') {
      message = rawResponse;
    } else if (typeof rawResponse === 'object' && rawResponse !== null) {
      const payload = rawResponse as Record<string, any>;
      message = payload.message || message;
      errorName = payload.error || errorName;
    }

    response.status(status).json({
      statusCode: status,
      error: errorName,
      message,
      path: request.originalUrl,
      method: request.method,
      requestId: request.requestId || null,
      timestamp: new Date().toISOString(),
    });
  }
}
