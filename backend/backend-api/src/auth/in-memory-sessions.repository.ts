import { Injectable } from '@nestjs/common';
import type { SessionsRepository } from './sessions.repository';

@Injectable()
export class InMemorySessionsRepository implements SessionsRepository {
  private readonly sessions = new Map<string, number>();

  async create(token: string, userId: number): Promise<void> {
    this.sessions.set(token, userId);
  }

  async findUserId(token: string): Promise<number | undefined> {
    return this.sessions.get(token);
  }

  async revoke(token: string): Promise<void> {
    this.sessions.delete(token);
  }
}
