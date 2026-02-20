import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { UnitDimension } from '../../domain/unit.entity';

export class UpdateUnitDto {
  @IsString()
  @MaxLength(100)
  @IsOptional()
  name?: string;

  @IsString()
  @MaxLength(10)
  @IsOptional()
  symbol?: string;

  @IsEnum(UnitDimension)
  @IsOptional()
  dimension?: UnitDimension;

  @IsNumber()
  @IsOptional()
  conversionFactor?: number;

  @IsBoolean()
  @IsOptional()
  allowDecimals?: boolean;

  @IsBoolean()
  @IsOptional()
  isBase?: boolean;

  @IsUUID()
  @IsOptional()
  baseUnitId?: string | null;

  @IsBoolean()
  @IsOptional()
  active?: boolean;
}
