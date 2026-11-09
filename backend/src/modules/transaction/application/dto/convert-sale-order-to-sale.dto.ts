import {
  IsUUID,
  IsOptional,
  IsObject,
  IsNumber,
  Min,
  IsArray,
  IsDateString,
  ValidateNested,
  IsString,
  IsNotEmpty,
  Matches,
} from 'class-validator';
import { Type } from 'class-transformer';

class PaymentTermDto {
  @IsDateString()
  dueDate!: string;

  @IsNumber()
  @Min(0.01)
  amount!: number;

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

  // Invoice folio is mandatory and entered by the user. It is never generated.
  @IsString()
  @IsNotEmpty({ message: 'El folio de factura es obligatorio' })
  @Matches(/^[A-Za-z0-9-]{1,20}$/, {
    message: 'El folio debe tener hasta 20 caracteres alfanuméricos o guiones',
  })
  invoiceFolio!: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => PaymentTermDto)
  paymentTerms!: PaymentTermDto[]; // Payment terms for the sale

  @IsUUID()
  @IsOptional()
  invoiceMediaId?: string; // Optional: ID of invoice PDF to attach
}
