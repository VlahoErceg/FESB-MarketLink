import {
  ConflictException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { DataSource } from 'typeorm';
import type { AuthUser, UserRole } from './auth.types';
import type { UserProfileUpdate, UsersRepository } from './users.repository';

interface UserRow {
  user_id: number;
  email: string;
  first_name: string;
  last_name: string;
  phone: string | null;
  password_hash: string;
  roles: UserRole[];
}

interface RoleRow {
  role_id: number;
  role_name: UserRole;
}

const userSelect = `
  SELECT
    u.user_id,
    u.email,
    u.first_name,
    u.last_name,
    u.phone,
    u.password_hash,
    COALESCE(
      array_agg(DISTINCT r.role_name) FILTER (WHERE r.role_name IS NOT NULL),
      ARRAY[]::varchar[]
    ) AS roles
  FROM public.users u
  LEFT JOIN public.user_roles ur ON ur.user_id = u.user_id
  LEFT JOIN public.roles r ON r.role_id = ur.role_id
`;

@Injectable()
export class TypeOrmUsersRepository implements UsersRepository {
  constructor(private readonly dataSource: DataSource) {}

  async findByEmail(email: string): Promise<AuthUser | undefined> {
    const rows = (await this.dataSource.query(
      `${userSelect} WHERE LOWER(u.email) = LOWER($1) GROUP BY u.user_id`,
      [email],
    )) as UserRow[];

    return rows[0] ? this.toAuthUser(rows[0]) : undefined;
  }

  async findById(id: number): Promise<AuthUser | undefined> {
    const rows = (await this.dataSource.query(
      `${userSelect} WHERE u.user_id = $1 GROUP BY u.user_id`,
      [id],
    )) as UserRow[];

    return rows[0] ? this.toAuthUser(rows[0]) : undefined;
  }

  async create(user: Omit<AuthUser, 'id'>): Promise<AuthUser> {
    try {
      return await this.dataSource.transaction(async (manager) => {
        const roleNames = [...new Set(user.roles)];
        const roles = (await manager.query(
          'SELECT role_id, role_name FROM public.roles WHERE role_name = ANY($1::varchar[])',
          [roleNames],
        )) as RoleRow[];

        if (roles.length !== roleNames.length) {
          throw new InternalServerErrorException(
            'One or more required user roles are not configured.',
          );
        }

        const rows = (await manager.query(
          `INSERT INTO public.users
            (email, password_hash, first_name, last_name, phone, account_type)
           VALUES ($1, $2, $3, $4, $5, 'individual')
           RETURNING user_id, email, first_name, last_name, phone, password_hash`,
          [
            user.email,
            user.passwordHash,
            user.firstName,
            user.lastName,
            user.phone ?? null,
          ],
        )) as Omit<UserRow, 'roles'>[];
        const row = rows[0];

        for (const role of roles) {
          await manager.query(
            'INSERT INTO public.user_roles (user_id, role_id) VALUES ($1, $2)',
            [row.user_id, role.role_id],
          );
        }

        return this.toAuthUser({
          ...row,
          roles: roles.map((role) => role.role_name),
        });
      });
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
    const columnByProperty = {
      email: 'email',
      firstName: 'first_name',
      lastName: 'last_name',
      phone: 'phone',
    } as const;
    const assignments: string[] = [];
    const values: unknown[] = [id];

    for (const property of Object.keys(columnByProperty) as Array<
      keyof typeof columnByProperty
    >) {
      const value = profile[property];
      if (value !== undefined) {
        values.push(value);
        assignments.push(`${columnByProperty[property]} = $${values.length}`);
      }
    }

    if (assignments.length === 0) {
      return this.findById(id);
    }

    try {
      const result = (await this.dataSource.query(
        `UPDATE public.users
         SET ${assignments.join(', ')}, updated_at = CURRENT_TIMESTAMP
         WHERE user_id = $1
         RETURNING user_id`,
        values,
      )) as Array<{ user_id: number }>;

      return result[0] ? this.findById(id) : undefined;
    } catch (error) {
      if (this.isUniqueViolation(error)) {
        throw new ConflictException('Ova e-pošta već je registrirana.');
      }

      throw error;
    }
  }

  private toAuthUser(row: UserRow): AuthUser {
    return {
      id: row.user_id,
      email: row.email,
      firstName: row.first_name,
      lastName: row.last_name,
      ...(row.phone !== null && { phone: row.phone }),
      passwordHash: row.password_hash,
      roles: row.roles,
    };
  }

  private isUniqueViolation(error: unknown): boolean {
    return (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      error.code === '23505'
    );
  }
}
