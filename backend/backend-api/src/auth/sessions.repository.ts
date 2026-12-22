export interface SessionsRepository {
  create(token: string, userId: number): Promise<void>;
  findUserId(token: string): Promise<number | undefined>;
  revoke(token: string): Promise<void>;
}
