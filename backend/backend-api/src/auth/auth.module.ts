import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AccessTokenGuard } from './access-token.guard';
import { InMemorySessionsRepository } from './in-memory-sessions.repository';
import { InMemoryUsersRepository } from './in-memory-users.repository';
import { RolesGuard } from './roles.guard';
import { SESSIONS_REPOSITORY } from './sessions.repository';
import { USERS_REPOSITORY } from './users.repository';

@Module({
  controllers: [AuthController],
  providers: [
    AuthService,
    AccessTokenGuard,
    RolesGuard,
    InMemoryUsersRepository,
    InMemorySessionsRepository,
    {
      provide: USERS_REPOSITORY,
      useExisting: InMemoryUsersRepository,
    },
    {
      provide: SESSIONS_REPOSITORY,
      useExisting: InMemorySessionsRepository,
    },
  ],
  exports: [
    AuthService,
    AccessTokenGuard,
    RolesGuard,
    USERS_REPOSITORY,
    SESSIONS_REPOSITORY,
  ],
})
export class AuthModule {}
