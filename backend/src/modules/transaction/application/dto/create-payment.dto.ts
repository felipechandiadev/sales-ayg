import { IsUUID, IsEnum, IsOptional, IsObject, IsNumber, Min, IsString, IsArray } from 'class-validator';
import { PaymentMethod } from '@shared/enums/transaction.enums';

export class CreatePaymentDto {
    @IsUUID()
    debtCommitmentId!: string;

    @IsUUID()
    @IsOptional()
    customerId?: string; // Optional - can be extracted from commitment relation

    @IsUUID()
    @IsOptional()
    userId?: string; // Set by controller from JWT, not from client

    @IsNumber()
    @Min(0.01)
    amount!: number;

    @IsEnum(PaymentMethod)
    paymentMethod!: PaymentMethod;

    @IsString()
    @IsOptional()
    reference?: string; // Cheque #, transferencia ref, etc.

    @IsString()
    @IsOptional()
    notes?: string; // Optional notes about the payment

    @IsArray()
    @IsOptional()
    mediaIds?: string[]; // Optional media IDs for proofs/receipts

    @IsObject()
    @IsOptional()
    metadata?: {
        bank?: string;
        checkNumber?: string;
        dueDate?: string;
        notes?: string;
        reference?: string;
    };
}
