import {
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { toPublicUser, type PublicUser } from '../auth/auth.types';
import {
  USERS_REPOSITORY,
  type UserProfileUpdate,
  type UsersRepository,
} from '../auth/users.repository';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY)
    private readonly users: UsersRepository,
  ) {}

  async getProfile(id: number): Promise<PublicUser> {
    const user = await this.users.findById(id);
    if (!user) {
      throw new NotFoundException('Korisnik nije pronađen.');
    }

    return toPublicUser(user);
  }

  async updateProfile(id: number, dto: UpdateUserDto): Promise<PublicUser> {
    const profile: UserProfileUpdate = {
      ...(dto.firstName !== undefined && { firstName: dto.firstName.trim() }),
      ...(dto.lastName !== undefined && { lastName: dto.lastName.trim() }),
      ...(dto.email !== undefined && {
        email: dto.email.trim().toLowerCase(),
      }),
      ...(dto.phone !== undefined && { phone: dto.phone.trim() }),
    };
    const user = await this.users.updateProfile(id, profile);
    if (!user) {
      throw new NotFoundException('Korisnik nije pronađen.');
    }

    return toPublicUser(user);
  }
}
