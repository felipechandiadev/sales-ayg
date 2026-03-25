import { IsString, IsOptional, MinLength } from 'class-validator';

export class CreateCompanyDto {
  @IsString()
  @MinLength(3)
  razonSocial!: string;

  @IsString()
  @MinLength(9)
  rut!: string;

  @IsString()
  @IsOptional()
  giro?: string;

  @IsString()
  @IsOptional()
  direccionLegal?: string;

  @IsString()
  @IsOptional()
  telefono?: string;

  @IsString()
  @IsOptional()
  emailCorporativo?: string;

  @IsOptional()
  bankAccounts?: any[];

  @IsString()
  @IsOptional()
  logoUrl?: string;
}
