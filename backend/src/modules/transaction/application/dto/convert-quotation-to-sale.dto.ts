import { IsString, IsUUID, IsNotEmpty } from 'class-validator';

export class ConvertQuotationToSaleDto {
    @IsUUID()
    @IsNotEmpty()
    quotationId!: string;

    @IsString()
    @IsNotEmpty()
    invoiceFolio!: string;

    @IsString()
    @IsNotEmpty()
    documentUrl!: string;

    @IsUUID()
    @IsNotEmpty()
    userId!: string;
}
