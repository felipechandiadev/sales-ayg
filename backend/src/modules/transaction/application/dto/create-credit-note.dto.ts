import { IsUUID, IsNumber, Min, IsOptional, IsString } from 'class-validator';

export class CreateCreditNoteDto {
    @IsUUID()
    originalTransactionId!: string; // venta que se anula

    @IsNumber()
    @Min(0.01)
    amount!: number; // monto a devolver o refacturar (incluye IVA)

    @IsOptional()
    @IsString()
    reason?: string;
}
