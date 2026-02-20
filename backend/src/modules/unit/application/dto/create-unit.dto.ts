import { IsBoolean, IsEnum, IsNumber, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';
import { UnitDimension } from '../../domain/unit.entity';

export class CreateUnitDto {
  @IsString()
  @MaxLength(100)
  name!: string;

  @IsString()
  @MaxLength(10)
  symbol!: string;

  @IsEnum(UnitDimension)
  dimension!: UnitDimension;

  @IsNumber()
  conversionFactor!: number;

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
