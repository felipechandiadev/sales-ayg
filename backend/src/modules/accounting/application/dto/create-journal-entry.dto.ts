import { IsString, IsNumber, IsNotEmpty, IsOptional } from 'class-validator';

export class CreateJournalEntryDto {
  @IsString()
  @IsNotEmpty()
  accountId!: string;

  @IsNumber()
  @IsNotEmpty()
  debit!: number;

  @IsNumber()
  @IsNotEmpty()
  credit!: number;

  @IsString()
  @IsNotEmpty()
  description!: string;

  @IsString()
  @IsNotEmpty()
  referenceType!: string;

  @IsString()
  @IsNotEmpty()
  referenceId!: string;

  @IsString()
  @IsNotEmpty()
  documentNumber!: string;
}
