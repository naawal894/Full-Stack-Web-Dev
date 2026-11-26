import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any, info: any) {
    if (err || !user) {
      const message = info?.message || 'Authentication token is missing or invalid';
      throw new UnauthorizedException(message);
    }
    return user;
  }
}
