import type { AuthUser } from './auth.types';

export const USERS_REPOSITORY = Symbol('USERS_REPOSITORY');

export type UserProfileUpdate = Partial<
  Pick<AuthUser, 'email' | 'firstName' | 'lastName' | 'phone'>
>;

export interface UsersRepository {
  findByEmail(email: string): Promise<AuthUser | undefined>;
  findById(id: number): Promise<AuthUser | undefined>;
  create(user: Omit<AuthUser, 'id'>): Promise<AuthUser>;
  updateProfile(
    id: number,
    profile: UserProfileUpdate,
  ): Promise<AuthUser | undefined>;
}
