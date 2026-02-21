import { IsEmail, IsEnum, IsOptional, IsString, IsUUID, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { Index } from 'typeorm';
import { UserRole } from '../../domain/user.entity';
import { DocumentType } from '../../../person/domain/person.entity';

class PersonInfoDto {
  @IsString()
  @IsOptional()
  firstName?: string;

  @IsString()
  @IsOptional()
  lastName?: string;

  @IsEnum(DocumentType)
  @IsOptional()
  documentType?: DocumentType;

  @IsString()
  @IsOptional()
  documentNumber?: string;

  @IsString()
  @IsOptional()
  phone?: string;
}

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

  @IsOptional()
  @ValidateNested()
  @Type(() => PersonInfoDto)
  person?: PersonInfoDto;
}
