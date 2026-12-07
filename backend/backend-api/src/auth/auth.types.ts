import type { Request } from 'express';

export type UserRole = 'buyer' | 'seller' | 'admin';

export interface AuthUser {
  id: number;
  email: string;
  firstName: string;
  lastName: string;
  roles: UserRole[];
  phone?: string;
  passwordHash: string;
}

export type PublicUser = Omit<AuthUser, 'passwordHash'>;

export interface AuthenticatedRequest extends Request {
  authToken: string;
  user: PublicUser;
}

export function toPublicUser(user: AuthUser): PublicUser {
  return {
    id: user.id,
    email: user.email,
    firstName: user.firstName,
    lastName: user.lastName,
    roles: [...user.roles],
    ...(user.phone !== undefined && { phone: user.phone }),
  };
}
