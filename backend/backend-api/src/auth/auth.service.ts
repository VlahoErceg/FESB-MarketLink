import { Injectable, Inject, UnauthorizedException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { RegisterDto, LoginDto } from './dto/auth.dto';
import type { UsersRepository } from './users.repository';      
import type { SessionsRepository } from './sessions.repository'; 
import { USERS_REPOSITORY, SESSIONS_REPOSITORY } from '../common/tokens';

@Injectable()
export class AuthService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly usersRepo: UsersRepository,
    @Inject(SESSIONS_REPOSITORY) private readonly sessionsRepo: SessionsRepository,
  ) {}

  async register(dto: RegisterDto) {
    const user = await this.usersRepo.create({
      email: dto.email,
      passwordHash: await bcrypt.hash(dto.password, 10),
      firstName: dto.firstName,
      lastName: dto.lastName,
      phone: dto.phone,
      roles: ['buyer'],
    });

    const token = `token-${user.id}-${Date.now()}`;
    await this.sessionsRepo.create(token, user.id);

    return {
      token,
      user: { id: user.id, email: user.email, roles: user.roles },
    };
  }

  async login(dto: LoginDto) {
    const user = await this.usersRepo.findByEmail(dto.email);

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const valid = await bcrypt.compare(dto.password, user.passwordHash);
    if (!valid) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = `token-${user.id}-${Date.now()}`;
    await this.sessionsRepo.create(token, user.id);

    return {
      token,
      user: { id: user.id, email: user.email, roles: user.roles },
    };
  }

  async logout(token: string) {
    await this.sessionsRepo.revoke(token);
    return `This action logs out a user`;
  }

}



