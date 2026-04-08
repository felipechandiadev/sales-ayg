import { IsDecimal, IsEmail, IsEnum, IsNumber, IsOptional, IsString, MaxLength } from 'class-validator';
import { PersonType, DocumentType } from '@modules/person/domain/person.entity';
import { RegionEnum } from '@shared/enums/regions.enum';

export class CreateCustomerDto {
  // Datos de Person
  @IsEnum(PersonType)
  @IsOptional()
  personType?: PersonType;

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

  // Datos de Customer
  @IsNumber()
  @IsOptional()
  creditLimit?: number;

  @IsNumber()
  @IsOptional()
  paymentTermsDays?: number;

  @IsString()
  @IsOptional()
  assignedSellerId?: string;
}
