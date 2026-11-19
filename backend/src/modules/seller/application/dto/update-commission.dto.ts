import { IsOptional, IsEnum, IsNumber, IsString, IsUUID, Min, Max, MinLength, MaxLength } from 'class-validator';
import { CommissionType } from '../../domain/seller.entity';

/**
 * UpdateCommissionDTO
 *
 * Data transfer object for updating seller commission.
 * Allows updating commission type, percentage, or both. El motivo es obligatorio: queda en el historial.
 */
export class UpdateCommissionDTO {
  @IsOptional()
  @IsEnum(CommissionType, { message: 'Commission type must be SALES or COLLECTION' })
  commissionType?: CommissionType;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 }, { message: 'Commission percentage must be a number' })
  @Min(0, { message: 'Commission percentage must be at least 0' })
  @Max(100, { message: 'Commission percentage must be at most 100' })
  commissionPercentage?: number;

  /** Plan escalonado a asignar; null lo quita; omitirlo lo deja como está. */
  @IsOptional()
  @IsUUID()
  commissionPlanId?: string | null;

  @IsString({ message: 'Debes indicar el motivo del cambio' })
  @MinLength(3, { message: 'El motivo debe tener al menos 3 caracteres' })
  @MaxLength(500, { message: 'El motivo no puede superar los 500 caracteres' })
  reason!: string;
}
