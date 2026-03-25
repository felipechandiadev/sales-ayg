import { IsArray, IsEmail, IsEnum, IsOptional, IsString, MaxLength, ValidateNested } from 'class-validator';
import { Type } from 'class-transformer';
import { DocumentType, PersonType } from '@modules/person/domain/person.entity';
import { RegionEnum } from '@shared/enums/regions.enum';
import { PersonBankAccountDto } from './person-bank-account.dto';

export class CreatePersonDto {
  @IsEnum(PersonType)
  @IsOptional()
  type?: PersonType;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  firstName?: string;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  lastName?: string;

  @IsString()
  @MaxLength(255)
  @IsOptional()
  businessName?: string;

  @IsEnum(DocumentType)
  @IsOptional()
  documentType?: DocumentType | null;

  @IsString()
  @MaxLength(50)
  @IsOptional()
  documentNumber?: string;

  @IsEmail()
  @IsOptional()
  email?: string;

  @IsString()
  @MaxLength(50)
  @IsOptional()
  phone?: string;

  @IsString()
  @IsOptional()
  address?: string;

  @IsEnum(RegionEnum)
  @IsOptional()
  region?: RegionEnum | null;

  @IsString()
  @MaxLength(100)
  @IsOptional()
  commune?: string | null;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PersonBankAccountDto)
  @IsOptional()
  bankAccounts?: PersonBankAccountDto[] | null;
}
