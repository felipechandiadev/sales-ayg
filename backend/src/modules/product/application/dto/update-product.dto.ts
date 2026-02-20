import { IsString, IsNumber, IsOptional, IsBoolean, Length, Min } from 'class-validator';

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
    pricePerUnit?: number;

    @IsOptional()
    @IsBoolean()
    active?: boolean;
}
