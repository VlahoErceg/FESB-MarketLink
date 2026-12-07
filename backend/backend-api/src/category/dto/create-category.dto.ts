import { IsString, IsNotEmpty, IsOptional, IsInt } from 'class-validator';


export class CreateCategoryDto {
    @IsString()
    @IsNotEmpty()
    name: string;

    @IsOptional()
    @IsInt()
    parentCategoryId?: number;
}
