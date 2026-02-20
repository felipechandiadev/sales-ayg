import { IsString, IsNumber, IsUUID, IsOptional, IsBoolean, Length, Min } from 'class-validator';

export class CreateProductDto {
    @IsString()
    @Length(3, 255)
    name!: string; // Nombre del producto

    @IsOptional()
    @IsString()
    description?: string; // Descripción opcional

    @IsString()
    @Length(1, 50)
    sku!: string; // SKU único

    @IsNumber()
    @Min(0.01)
    pricePerUnit!: number; // Precio por unidad

    @IsUUID()
    unitId!: string; // ID de la unidad de medida

    @IsOptional()
    @IsBoolean()
    active?: boolean; // Estado activo
}
