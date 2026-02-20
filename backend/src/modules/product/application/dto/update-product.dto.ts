import { IsString, IsNumber, IsOptional, IsBoolean, IsUUID, Length, Min } from 'class-validator';

export class UpdateProductDto {
    @IsOptional()
    @IsString()
    @Length(3, 255)
    name?: string;

    @IsOptional()
    @IsString()
    description?: string;

    @IsOptional()
    @IsNumber()
    @Min(0.01)
    price?: number;

    @IsOptional()
    @IsUUID()
    unitId?: string; // Unidad de medida (opcional en actualización)

    @IsOptional()
    @IsUUID()
    categoryId?: string;

    @IsOptional()
    @IsBoolean()
    active?: boolean;
}
