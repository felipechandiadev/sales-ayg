import { IsString, IsNumber, IsOptional, IsBoolean, IsUUID, Length, Min } from 'class-validator';
import { Type } from 'class-transformer';

export class UpdateProductDto {
    @IsOptional()
    @IsString()
    @Length(3, 255)
    name?: string;

    @IsOptional()
    @IsString()
    description?: string | null;

    @IsOptional()
    @Type(() => Number)
    @IsNumber()
    @Min(0.01)
    price?: number;

    @IsOptional()
    @IsUUID()
    unitId?: string; // Unidad de medida (opcional en actualización)

    @IsOptional()
    @IsUUID()
    categoryId?: string | null;

    @IsOptional()
    @IsString()
    @Length(1, 100)
    barcode?: string | null;

    @IsOptional()
    @IsBoolean()
    active?: boolean;
}
