import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { toPublicUser, type AuthUser, type PublicUser } from './auth.types';
import { hashPassword, verifyPassword } from './password';
import {
  SESSIONS_REPOSITORY,
  type SessionsRepository,
} from './sessions.repository';
import { RegisterDto, LoginDto } from './dto/create-auth.dto';
import {
  USERS_REPOSITORY,
  type UsersRepository,
} from './users.repository';

export interface AuthResponse {
  accessToken: string;
  tokenType: 'Bearer';
  user: PublicUser;
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly users: UsersRepository,
    @Inject(SESSIONS_REPOSITORY)
    private readonly sessions: SessionsRepository,
  ) {}

  async register(dto: RegisterDto): Promise<AuthResponse> {
    const email = dto.email.trim().toLowerCase();
    if (await this.users.findByEmail(email)) {
      throw new ConflictException('Ova e-pošta već je registrirana.');
    }

    const user = await this.users.create({
      email,
      firstName: dto.firstName.trim(),
      lastName: dto.lastName.trim(),
      roles: ['buyer'],
      passwordHash: await hashPassword(dto.password),
    });

    return this.createSession(user);
  }

  async login(dto: LoginDto): Promise<AuthResponse> {
    const user = await this.users.findByEmail(dto.email.trim().toLowerCase());
    if (!user || !(await verifyPassword(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('E-pošta ili lozinka nisu ispravni.');
    }

    return this.createSession(user);
  }

  async logout(token: string): Promise<{ message: string }> {
    await this.sessions.revoke(token);
    return { message: 'Uspješno ste se odjavili.' };
  }

  async findUserByToken(token: string): Promise<PublicUser | undefined> {
    const userId = await this.sessions.findUserId(token);
    if (userId === undefined) {
      return undefined;
    }

    const user = await this.users.findById(userId);
    return user ? toPublicUser(user) : undefined;
  }

  private async createSession(user: AuthUser): Promise<AuthResponse> {
    const accessToken = randomBytes(32).toString('hex');
    await this.sessions.create(accessToken, user.id);

    return {
      accessToken,
      tokenType: 'Bearer',
      user: toPublicUser(user),
    };
  }
}
