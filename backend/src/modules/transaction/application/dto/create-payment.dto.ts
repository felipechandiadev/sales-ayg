import { IsUUID, IsEnum, IsOptional, IsObject, IsNumber, Min } from 'class-validator';
import { PaymentMethod } from '@shared/enums/transaction.enums';

export class CreatePaymentDto {
    @IsUUID()
    debtCommitmentId!: string;

    @IsUUID()
    customerId!: string;

    @IsUUID()
    @IsOptional()
    userId?: string; // Set by controller from JWT, not from client

    @IsNumber()
    @Min(0.01)
    amount!: number;

    @IsEnum(PaymentMethod)
    paymentMethod!: PaymentMethod;

    @IsObject()
    @IsOptional()
    metadata?: {
        bank?: string;
        checkNumber?: string;
        dueDate?: string;
        notes?: string;
    };
}
