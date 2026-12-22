import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { QueryFailedError, Repository } from 'typeorm';
import type { AuthUser, UserRole } from './auth.types';
import { RoleEntity } from './entities/role.entity';
import {
  type UserProfileUpdate,
  type UsersRepository,
} from './users.repository';
import { UserEntity } from '../users/entities/user.entity';

const userRoles: readonly UserRole[] = ['buyer', 'seller', 'admin'];

function isUserRole(role: string): role is UserRole {
  return userRoles.some((validRole) => validRole === role);
}

@Injectable()
export class TypeOrmUsersRepository implements UsersRepository {
  constructor(
    @InjectRepository(UserEntity)
    private readonly users: Repository<UserEntity>,
    @InjectRepository(RoleEntity)
    private readonly roles: Repository<RoleEntity>,
  ) {}

  async findByEmail(email: string): Promise<AuthUser | undefined> {
    const user = await this.users.findOne({
      where: { email, isActive: true },
      relations: { roles: true },
    });
    return user ? this.toAuthUser(user) : undefined;
  }

  async findById(id: number): Promise<AuthUser | undefined> {
    const user = await this.users.findOne({
      where: { id, isActive: true },
      relations: { roles: true },
    });
    return user ? this.toAuthUser(user) : undefined;
  }

  async create(user: Omit<AuthUser, 'id'>): Promise<AuthUser> {
    const roles = await Promise.all(
      user.roles.map(async (name) => {
        const role = await this.roles.findOneBy({ name });
        if (!role) {
          throw new InternalServerErrorException(
            `Uloga ${name} nije konfigurirana u bazi.`,
          );
        }
        return role;
      }),
    );
    const entity = this.users.create({
      email: user.email,
      passwordHash: user.passwordHash,
      firstName: user.firstName,
      lastName: user.lastName,
      phone: user.phone ?? null,
      accountType: 'individual',
      companyName: null,
      taxId: null,
      isActive: true,
      roles,
    });

    try {
      return this.toAuthUser(await this.users.save(entity));
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Ova e-pošta već je registrirana.');
      }
      throw error;
    }
  }

  async updateProfile(
    id: number,
    profile: UserProfileUpdate,
  ): Promise<AuthUser | undefined> {
    const user = await this.users.findOne({
      where: { id, isActive: true },
      relations: { roles: true },
    });
    if (!user) {
      return undefined;
    }

    Object.assign(user, profile);
    try {
      return this.toAuthUser(await this.users.save(user));
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Ova e-pošta već je registrirana.');
      }
      throw error;
    }
  }

  private toAuthUser(user: UserEntity): AuthUser {
    return {
      id: user.id,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      roles: user.roles
        .map((role) => role.name)
        .filter(isUserRole),
      passwordHash: user.passwordHash,
      ...(user.phone !== null && { phone: user.phone }),
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      error instanceof QueryFailedError &&
      error.driverError.code === '23505'
    );
  }
}
