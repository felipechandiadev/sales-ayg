import { IsEmail, IsEnum, IsOptional, IsString, IsUUID } from 'class-validator';
import { Index } from 'typeorm';
import { UserRole } from '../../domain/user.entity';
import { DocumentType } from '../../../person/domain/person.entity';

class PersonInfoDto {
  @IsString()
  firstName!: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsEnum(DocumentType)
  @IsOptional()
  documentType?: DocumentType;

  @IsString()
  @IsOptional()
  @Index({ unique: true }) // validate uniqueness at DB level
  documentNumber?: string;

  @IsString()
  @IsOptional()
  phone?: string;
}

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

  @IsOptional()
  person?: PersonInfoDto;
}
