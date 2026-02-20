import { IsString, IsOptional, IsUUID, IsBoolean, Length } from 'class-validator';

export class CreateCategoryDto {
  @IsString()
  @Length(1, 255, { message: 'El nombre debe tener entre 1 y 255 caracteres' })
  name!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsBoolean()
  isActive?: boolean = true;

  @IsOptional()
  @IsUUID()
  parentId?: string;

  @IsOptional()
  @IsUUID()
  resultCenterId?: string;
}
