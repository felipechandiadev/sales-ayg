import { IsOptional, IsEnum, IsNumber, Min, Max } from 'class-validator';
import { CommissionType } from '../../domain/seller.entity';

/**
 * UpdateCommissionDTO
 *
 * Data transfer object for updating seller commission.
 * Allows updating commission type, percentage, or both.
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
}
