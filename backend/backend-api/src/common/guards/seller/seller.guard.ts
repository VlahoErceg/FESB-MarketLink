import { CanActivate, ExecutionContext, Injectable, ForbiddenException } from '@nestjs/common';
import { Observable } from 'rxjs';

@Injectable()
export class SellerGuard implements CanActivate {
  canActivate(
    context: ExecutionContext,
  ): boolean {
    const req = context.switchToHttp().getRequest();
    const role = req.user?.role;

    if (role !== 'seller' && role !== 'admin') {
      throw new ForbiddenException('Seller access required');
    }

    return true;
  }
}
