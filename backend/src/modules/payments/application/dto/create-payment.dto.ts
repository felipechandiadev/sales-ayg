import { IsString, IsNumber, IsEnum, IsOptional, IsUUID, IsDate } from 'class-validator';
import { Type } from 'class-transformer';

export enum PaymentMethod {
  CASH = 'CASH',
  TRANSFER = 'TRANSFER',
  CHEQUE = 'CHEQUE',
  LETTER = 'LETTER',
}

export class CreatePaymentDto {
  @IsUUID()
  customerId!: string;

  @IsUUID()
  sellerId!: string;

  @IsNumber()
  amount!: number;

  @IsEnum(PaymentMethod)
  method!: PaymentMethod;

  @IsString()
  @IsOptional()
  reference?: string;

  @IsDate()
  @Type(() => Date)
  @IsOptional()
  paymentDate?: Date;

  @IsString()
  @IsOptional()
  notes?: string;

  @IsString()
  @IsOptional()
  receiptNumber?: string;
}
