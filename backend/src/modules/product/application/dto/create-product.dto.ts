import { IsString, IsNumber, IsUUID, IsOptional, Length, Min, IsNotEmpty } from 'class-validator';

export class CreateProductDto {
    @IsString()
    @Length(3, 255)
    name!: string; // Nombre del producto

    @IsOptional()
    @IsString()
    description?: string; // Descripción opcional

    @IsNumber()
    @Min(0.01)
    price!: number; // Precio del producto

    @IsUUID()
    @IsNotEmpty()
    unitId!: string; // ID de la unidad de medida (requerido)

    @IsOptional()
    @IsUUID()
    categoryId?: string; // ID de la categoría (opcional)
}

