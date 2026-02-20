import { IsEmail, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { UserRole } from '../../domain/user.entity';

export class UpdateUserDto {
  @IsString()
  @IsOptional()
  userName?: string;

  @IsString()
  @IsOptional()
  pass?: string;

  @IsEmail()
  @IsOptional()
  mail?: string;

  @IsEnum(UserRole)
  @IsOptional()
  rol?: UserRole;

  @IsUUID()
  @IsOptional()
  personId?: string | null;
}
