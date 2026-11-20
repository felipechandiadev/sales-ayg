import { IsEnum, IsNumber, IsOptional, IsString, IsUUID, Matches, Max, Min } from 'class-validator';
import { CommissionType } from '../../domain/seller.entity';

export class SimulateCommissionDto {
  @IsUUID()
  sellerId!: string;

  /** Mes a simular (YYYY-MM). Por defecto, el mes en curso. */
  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'El período debe tener formato YYYY-MM' })
  period?: string;

  @IsOptional()
  @IsEnum(CommissionType)
  commissionType?: CommissionType;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(100)
  commissionPercentage?: number;

  /** Plan a simular; null simula sin plan; omitirlo mantiene el actual. */
  @IsOptional()
  @IsUUID()
  commissionPlanId?: string | null;
}
