import { IsArray, IsInt, IsOptional, IsString, IsUUID, MaxLength, Min } from 'class-validator';

export class CreateCashSettlementDto {
  /** Pesos chilenos: monto entero. */
  @IsInt()
  @Min(1)
  amount!: number;

  @IsString()
  @IsOptional()
  @MaxLength(1000)
  notes?: string;

  @IsArray()
  @IsUUID('all', { each: true })
  @IsOptional()
  mediaIds?: string[];
}

export class RejectCashSettlementDto {
  @IsString()
  @MaxLength(1000)
  reason!: string;
}
