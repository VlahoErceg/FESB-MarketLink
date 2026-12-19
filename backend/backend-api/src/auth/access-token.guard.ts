import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import type { AuthenticatedRequest } from './auth.types';
import { AuthService } from './auth.service';

@Injectable()
export class AccessTokenGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const authorization = request.headers.authorization;
    const match = authorization?.match(/^Bearer\s+(\S+)$/i);

    if (!match) {
      throw new UnauthorizedException('Potreban je valjani Bearer token.');
    }

    const user = await this.authService.findUserByToken(match[1]);
    if (!user) {
      throw new UnauthorizedException(
        'Token nije valjan ili je sesija odjavljena.',
      );
    }

    request.authToken = match[1];
    request.user = user;
    return true;
  }
}
