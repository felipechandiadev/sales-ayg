import { IsEnum, IsString, MaxLength, IsOptional } from 'class-validator';
import { BankName, AccountTypeName } from '@modules/person/domain/person.entity';

export class PersonBankAccountDto {
  @IsString()
  @MaxLength(50)
  accountKey!: string;

  @IsEnum(BankName)
  bankName!: BankName;

  @IsEnum(AccountTypeName)
  accountType!: AccountTypeName;

  @IsString()
  @MaxLength(30)
  accountNumber!: string;

  @IsString()
  @MaxLength(10)
  @IsOptional()
  routingNumber?: string;
}
