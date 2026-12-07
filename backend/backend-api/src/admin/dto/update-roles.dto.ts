import { IsArray, IsString } from 'class-validator';

export class UpdateRolesDto {
  @IsArray()
  @IsString({ each: true })
  roles: string[];
}
