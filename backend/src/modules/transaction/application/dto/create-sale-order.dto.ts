import { IsEnum, IsUUID, IsOptional, IsObject, IsNumber, Min } from 'class-validator';
import { PaymentMethod } from '@shared/enums/transaction.enums';

export class CreateSaleOrderDto {
    @IsUUID()
    customerId!: string;

    @IsUUID()
    @IsOptional()
    userId?: string; // Set by controller from JWT, not from client

    @IsNumber()
    @Min(0.01)
    amount!: number;

    @IsEnum(PaymentMethod)
    @IsOptional()
    paymentMethod?: PaymentMethod;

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
        netAmount?: number;
        taxAmount?: number;
        notes?: string;
    };
}
