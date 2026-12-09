import { IsIn, IsOptional, IsString } from 'class-validator';

export class UpdateReportDto {
  @IsIn(['PENDING', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED' ])
  status: string;

  @IsString()
  @IsOptional()
  notes?: string;
}
