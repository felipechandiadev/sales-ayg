import { IsEmail, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { UserRole } from '../../domain/user.entity';

export class CreateUserDto {
  @IsString()
  userName!: string;

  @IsString()
  pass!: string;

  @IsEmail()
  mail!: string;

  @IsEnum(UserRole)
  @IsOptional()
  rol?: UserRole;

  @IsUUID()
  @IsOptional()
  personId?: string | null;
}
