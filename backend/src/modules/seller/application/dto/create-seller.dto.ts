import { IsString, IsNumber, IsOptional, IsUUID } from 'class-validator';

export class CreateSellerDto {
  @IsUUID()
  personId!: string;

  @IsNumber()
  @IsOptional()
  commissionRate?: number;

  @IsString()
  @IsOptional()
  bankAccount?: string;

  @IsString()
  @IsOptional()
  bankCode?: string;

  @IsString()
  @IsOptional()
  bankAccountType?: string;
}
