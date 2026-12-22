import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';

import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { TypeOrmUsersRepository } from './typeorm-users.repository';
import { TypeOrmSessionsRepository } from './typeorm-sessions.repository';
import { UserEntity } from '../users/entities/user.entity';  // ← add
import { RoleEntity } from './entities/role.entity';          // ← add
import { SessionEntity } from './entities/session.entity';    // ← add
import { SESSIONS_REPOSITORY, USERS_REPOSITORY } from '../common/tokens';


@Module({
  imports: [
    TypeOrmModule.forFeature([UserEntity, RoleEntity, SessionEntity]), 
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    { provide: USERS_REPOSITORY, useClass: TypeOrmUsersRepository },
    { provide: SESSIONS_REPOSITORY, useClass: TypeOrmSessionsRepository },
  ],
})
export class AuthModule {}
