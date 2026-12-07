import { ConflictException, Injectable } from '@nestjs/common';
import type { AuthUser, UserRole } from './auth.types';
import { mockUsers } from './mock-users';
import { hashPasswordSync } from './password';
import type {
  UserProfileUpdate,
  UsersRepository,
} from './users.repository';

const roleMap: Record<'BUYER' | 'SELLER' | 'ADMIN', UserRole> = {
  BUYER: 'buyer',
  SELLER: 'seller',
  ADMIN: 'admin',
};

@Injectable()
export class InMemoryUsersRepository implements UsersRepository {
  private readonly users = new Map<number, AuthUser>();
  private nextId = 1;

  constructor() {
    if (process.env.NODE_ENV === 'production') {
      return;
    }

    for (const mockUser of mockUsers) {
      const user: AuthUser = {
        id: mockUser.id,
        email: mockUser.email.toLowerCase(),
        firstName: mockUser.firstName,
        lastName: mockUser.lastName,
        roles: [roleMap[mockUser.role]],
        passwordHash: hashPasswordSync(mockUser.password),
      };
      this.users.set(user.id, user);
      this.nextId = Math.max(this.nextId, user.id + 1);
    }
  }

  async findByEmail(email: string): Promise<AuthUser | undefined> {
    const user = [...this.users.values()].find(
      (candidate) => candidate.email === email,
    );
    return user ? this.copyUser(user) : undefined;
  }

  async findById(id: number): Promise<AuthUser | undefined> {
    const user = this.users.get(id);
    return user ? this.copyUser(user) : undefined;
  }

  async create(user: Omit<AuthUser, 'id'>): Promise<AuthUser> {
    if ([...this.users.values()].some((item) => item.email === user.email)) {
      throw new ConflictException('Ova e-pošta već je registrirana.');
    }

    const newUser: AuthUser = {
      ...user,
      id: this.nextId,
      roles: [...user.roles],
    };
    this.users.set(this.nextId, newUser);
    this.nextId += 1;
    return this.copyUser(newUser);
  }

  async updateProfile(
    id: number,
    profile: UserProfileUpdate,
  ): Promise<AuthUser | undefined> {
    const user = this.users.get(id);
    if (!user) {
      return undefined;
    }

    if (
      profile.email &&
      [...this.users.values()].some(
        (candidate) => candidate.id !== id && candidate.email === profile.email,
      )
    ) {
      throw new ConflictException('Ova e-pošta već je registrirana.');
    }

    const updatedUser = { ...user, ...profile };
    this.users.set(id, updatedUser);
    return this.copyUser(updatedUser);
  }

  private copyUser(user: AuthUser): AuthUser {
    return { ...user, roles: [...user.roles] };
  }
}
