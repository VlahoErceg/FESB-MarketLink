import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateReportDto {
  @IsIn(['resolved', 'dismissed'])
  status: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
