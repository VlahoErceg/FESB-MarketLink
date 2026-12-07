import { IsIn, IsOptional, IsString } from 'class-validator';

export class CreateReportDto {
  @IsIn(['spam', 'fake', 'inappropriate', 'other'])
  reason: string;

  @IsString()
  @IsOptional()
  description?: string;
}
