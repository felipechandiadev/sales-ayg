import { IsString, IsEnum, IsOptional, IsBoolean } from 'class-validator';

export class CreateCompanyAccountDTO {
    @IsString({ message: 'accountNumber debe ser un string' })
    accountNumber!: string;

    @IsString({ message: 'bankName debe ser un string' })
    bankName!: string;

    @IsString({ message: 'accountHolder debe ser un string' })
    accountHolder!: string;

    @IsEnum(['Cuenta Corriente', 'Cuenta de Ahorro', 'Cuenta de Inversión'], {
        message: 'accountType debe ser uno de: Cuenta Corriente, Cuenta de Ahorro, Cuenta de Inversión',
    })
    accountType!: 'Cuenta Corriente' | 'Cuenta de Ahorro' | 'Cuenta de Inversión';

    @IsEnum(['CLP', 'UF', 'USD', 'EUR'], {
        message: 'currency debe ser uno de: CLP, UF, USD, EUR',
    })
    currency!: 'CLP' | 'UF' | 'USD' | 'EUR';

    @IsOptional()
    @IsString({ message: 'notes debe ser un string' })
    notes?: string;
}
