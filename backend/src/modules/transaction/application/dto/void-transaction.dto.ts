import { IsEnum, IsUUID, IsString, IsOptional } from 'class-validator';
import { TransactionType } from '@shared/enums/transaction.enums';

export class VoidTransactionDto {
    @IsUUID()
    transactionId!: string; // ID de la transacción a anular

    @IsUUID()
    @IsOptional()
    userId?: string; // Set by controller from JWT, not from client

    @IsString()
    @IsOptional()
    reason?: string; // Razón de la anulación
}
