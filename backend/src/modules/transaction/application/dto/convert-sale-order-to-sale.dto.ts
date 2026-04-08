import {
  IsEnum,
  IsUUID,
  IsOptional,
  IsObject,
  IsNumber,
  Min,
  IsArray,
  IsDateString,
  ValidateNested,
  IsString,
} from 'class-validator';
import { Type } from 'class-transformer';
import { PaymentMethod } from '@shared/enums/transaction.enums';

class PaymentTermDto {
  @IsDateString()
  dueDate!: string;

  @IsNumber()
  @Min(0.01)
  amount!: number;

  @IsEnum(PaymentMethod)
  paymentMethod!: PaymentMethod;

  @IsOptional()
  @IsObject()
  metadata?: {
    bank?: string;
    checkNumber?: string;
  };
}

/**
 * DTO for converting a Sale Order (SALE_ORDER) to a confirmed Sale (SALE)
 * Includes payment terms and optional invoice media attachment
 */
export class ConvertSaleOrderToSaleDto {
  @IsUUID()
  saleOrderId!: string; // ID of the SALE_ORDER transaction to convert

  @IsString()
  @IsOptional()
  invoiceFolio?: string; // Invoice folio number entered by user

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentTermDto)
  paymentTerms!: PaymentTermDto[]; // Payment terms for the sale

  @IsUUID()
  @IsOptional()
  invoiceMediaId?: string; // Optional: ID of invoice PDF to attach
}
