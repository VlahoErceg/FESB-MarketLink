import { Injectable } from '@nestjs/common';

@Injectable()
export class AuthService {
  register(dto: any) {
    return `This action registers a new user`;
  }

  login(dto: any) {
    return `This action logs in a user`;
  }

  private revokedTokens = new Set<string>();

  logout(tokenId: string) {
    this.revokedTokens.add(tokenId);
    return `This action logs out a user`;
  }

  isRevoked(tokenId: string) {
    return this.revokedTokens.has(tokenId);
  }

}



