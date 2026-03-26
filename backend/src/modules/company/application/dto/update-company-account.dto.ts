import { PartialType } from '@nestjs/mapped-types';
import { CreateCompanyAccountDTO } from './create-company-account.dto';
import { IsBoolean, IsOptional } from 'class-validator';

export class UpdateCompanyAccountDTO extends PartialType(CreateCompanyAccountDTO) {
    @IsOptional()
    @IsBoolean({ message: 'isActive debe ser un boolean' })
    isActive?: boolean;
}
