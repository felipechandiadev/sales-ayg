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

export class CreateSaleDto {
    @IsUUID()
    customerId!: string;

    @IsUUID()
    @IsOptional()
    userId?: string; // Set by controller from JWT, not from client

    @IsNumber()
    @Min(0.01)
    amount!: number; // Monto total con IVA

    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => PaymentTermDto)
    paymentTerms!: PaymentTermDto[]; // Condiciones de pago

    @IsObject()
    @IsOptional()
    metadata?: {
        items?: Array<{
            productId: string;
            productName: string;
            quantity: number;
            unitPrice: number;
            total: number;
        }>;
        netAmount?: number; // Monto neto (sin IVA)
        taxAmount?: number; // IVA
        notes?: string;
    };
}
