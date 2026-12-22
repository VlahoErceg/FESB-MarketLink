import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { AccessTokenGuard } from './access-token.guard';
import { InMemorySessionsRepository } from './in-memory-sessions.repository';
import { InMemoryUsersRepository } from './in-memory-users.repository';
import { TypeOrmModule } from '@nestjs/typeorm';
import { RolesGuard } from './roles.guard';
import { SESSIONS_REPOSITORY } from './sessions.repository';
import { USERS_REPOSITORY } from './users.repository';
import { SessionEntity } from './entities/session.entity';
import { RoleEntity } from './entities/role.entity';
import { TypeOrmSessionsRepository } from './typeorm-sessions.repository';
import { TypeOrmUsersRepository } from './typeorm-users.repository';
import { UserEntity } from '../users/entities/user.entity';

const isTest = process.env.NODE_ENV === 'test';

@Module({
  imports: isTest
    ? []
    : [TypeOrmModule.forFeature([UserEntity, RoleEntity, SessionEntity])],
  controllers: [AuthController],
  providers: [
    AuthService,
    AccessTokenGuard,
    RolesGuard,
    ...(isTest
      ? [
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
        ]
      : [
          TypeOrmUsersRepository,
          TypeOrmSessionsRepository,
          {
            provide: USERS_REPOSITORY,
            useExisting: TypeOrmUsersRepository,
          },
          {
            provide: SESSIONS_REPOSITORY,
            useExisting: TypeOrmSessionsRepository,
          },
        ]),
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
