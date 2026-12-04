import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';
import { REQUEST_ID_HEADER } from '../constants';

export interface PipelineRequest extends Request {
  requestId?: string;
  requestStartTime?: number;
  pipelineTrace?: string[];
  user?: any;
}

export function appendPipelineTrace(req: PipelineRequest, stage: string): void {
  if (!req.pipelineTrace) {
    req.pipelineTrace = [];
  }
  req.pipelineTrace.push(stage);
}

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  use(req: PipelineRequest, res: Response, next: NextFunction): void {
    const incomingId = req.headers[REQUEST_ID_HEADER];
    const requestId =
      typeof incomingId === 'string' && incomingId.trim().length > 0
        ? incomingId.trim()
        : randomUUID();

    req.requestId = requestId;
    req.requestStartTime = Date.now();
    req.pipelineTrace = ['1.Middleware:RequestContextMiddleware'];

    // Normalize Bearer token header spacing if present
    if (typeof req.headers.authorization === 'string') {
      req.headers.authorization = req.headers.authorization.trim();
    }

    res.setHeader(REQUEST_ID_HEADER, requestId);
    next();
  }
}
