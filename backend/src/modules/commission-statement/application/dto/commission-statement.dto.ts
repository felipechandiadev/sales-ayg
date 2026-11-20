import { IsOptional, IsString, IsUUID, Matches, MaxLength } from 'class-validator';

export class GenerateStatementsDto {
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'El período debe tener formato YYYY-MM' })
  period!: string;

  /** Si se omite, se generan las de todos los vendedores. */
  @IsOptional()
  @IsUUID()
  sellerId?: string;
}

export class PeriodDto {
  @IsString()
  @Matches(/^\d{4}-(0[1-9]|1[0-2])$/, { message: 'El período debe tener formato YYYY-MM' })
  period!: string;
}

export class PayPeriodDto extends PeriodDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;
}

export class PayStatementDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string;
}
