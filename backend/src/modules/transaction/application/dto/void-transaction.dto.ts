import { IsUUID, IsString, IsOptional } from 'class-validator';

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
