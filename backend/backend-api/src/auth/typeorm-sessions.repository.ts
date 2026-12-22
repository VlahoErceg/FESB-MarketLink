import { createHash } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import type { SessionsRepository } from './sessions.repository';
import { SessionEntity } from './entities/session.entity';

@Injectable()
export class TypeOrmSessionsRepository implements SessionsRepository {
  constructor(
    @InjectRepository(SessionEntity)
    private readonly sessions: Repository<SessionEntity>,
  ) {}

  async create(token: string, userId: number): Promise<void> {
    const session = this.sessions.create({
      tokenHash: this.hashToken(token),
      userId,
    });
    await this.sessions.save(session);
  }

  async findUserId(token: string): Promise<number | undefined> {
    const session = await this.sessions.findOneBy({
      tokenHash: this.hashToken(token),
    });
    return session?.userId;
  }

  async revoke(token: string): Promise<void> {
    await this.sessions.delete({ tokenHash: this.hashToken(token) });
  }

  private hashToken(token: string): string {
    return createHash('sha256').update(token).digest('hex');
  }
}
