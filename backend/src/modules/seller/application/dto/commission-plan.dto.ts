import { Type } from 'class-transformer';
import { ArrayMaxSize, ArrayMinSize, IsArray, IsInt, IsNumber, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateNested } from 'class-validator';

export class PlanTierDto {
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(1000)
  fromPercent!: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  percentage!: number;
}

export class SavePlanDto {
  @IsString()
  @MinLength(2, { message: 'El nombre debe tener al menos 2 caracteres' })
  @MaxLength(100)
  name!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsInt()
  @Min(0)
  @Max(2_000_000_000)
  bonusAmount!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => PlanTierDto)
  tiers!: PlanTierDto[];
}

export class PreviewPlanDto {
  @IsInt()
  @Min(1)
  @Max(2_000_000_000)
  target!: number;

  @IsInt()
  @Min(0)
  @Max(2_000_000_000)
  bonusAmount!: number;

  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(8)
  @ValidateNested({ each: true })
  @Type(() => PlanTierDto)
  tiers!: PlanTierDto[];

  /** Cumplimientos (%) a simular. Por defecto 50, 80, 100 y 120. */
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(12)
  @IsNumber({}, { each: true })
  attainments?: number[];
}
