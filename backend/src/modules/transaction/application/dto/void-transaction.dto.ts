import { IsEnum, IsUUID, IsString, IsOptional } from 'class-validator';
import { TransactionType } from '@shared/enums/transaction.enums';

export class VoidTransactionDto {
    @IsUUID()
    transactionId!: string; // ID de la transacción a anular

    @IsUUID()
    userId!: string; // Usuario que realiza la anulación

    @IsString()
    @IsOptional()
    reason?: string; // Razón de la anulación
}
