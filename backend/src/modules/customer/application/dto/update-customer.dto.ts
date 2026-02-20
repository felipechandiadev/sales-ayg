import { IsDecimal, IsNumber, IsOptional, IsString } from 'class-validator';

export class UpdateCustomerDto {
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
