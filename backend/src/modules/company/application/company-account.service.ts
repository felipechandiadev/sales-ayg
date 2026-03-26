import {
    Injectable,
    NotFoundException,
    ConflictException,
    BadRequestException,
} from '@nestjs/common';
import { CompanyAccountRepository } from '../infrastructure/company-account.repository';
import { CreateCompanyAccountDTO } from './dto/create-company-account.dto';
import { UpdateCompanyAccountDTO } from './dto/update-company-account.dto';
import { CompanyAccount } from '../domain/company-account.entity';

@Injectable()
export class CompanyAccountService {
    constructor(private readonly accountRepository: CompanyAccountRepository) {}

    /**
     * Create a new company account
     */
    async create(
        companyId: string,
        createCompanyAccountDTO: CreateCompanyAccountDTO
    ): Promise<CompanyAccount> {
        // Check if account number already exists for this company
        const exists = await this.accountRepository.existsByAccountNumber(
            createCompanyAccountDTO.accountNumber,
            companyId
        );

        if (exists) {
            throw new ConflictException(
                `Una cuenta con el número ${createCompanyAccountDTO.accountNumber} ya existe para esta empresa`
            );
        }

        const account = this.accountRepository.create({
            companyId,
            ...createCompanyAccountDTO,
        });

        return this.accountRepository.save(account);
    }

    /**
     * Find all accounts for a company
     */
    async findByCompanyId(companyId: string): Promise<CompanyAccount[]> {
        return this.accountRepository.findByCompanyId(companyId);
    }

    /**
     * Find a single account by id and companyId
     */
    async findOne(accountId: string, companyId: string): Promise<CompanyAccount> {
        const account = await this.accountRepository.findByIdAndCompany(
            accountId,
            companyId
        );

        if (!account) {
            throw new NotFoundException(
                `La cuenta bancaria con id ${accountId} no existe`
            );
        }

        return account;
    }

    /**
     * Update a company account
     */
    async update(
        accountId: string,
        companyId: string,
        updateCompanyAccountDTO: UpdateCompanyAccountDTO
    ): Promise<CompanyAccount> {
        const account = await this.findOne(accountId, companyId);

        // If updating account number, check for duplicates
        if (updateCompanyAccountDTO.accountNumber &&
            updateCompanyAccountDTO.accountNumber !== account.accountNumber
        ) {
            const exists = await this.accountRepository.existsByAccountNumber(
                updateCompanyAccountDTO.accountNumber,
                companyId,
                accountId
            );

            if (exists) {
                throw new ConflictException(
                    `Una cuenta con el número ${updateCompanyAccountDTO.accountNumber} ya existe para esta empresa`
                );
            }
        }

        Object.assign(account, updateCompanyAccountDTO);
        return this.accountRepository.save(account);
    }

    /**
     * Soft delete a company account
     */
    async remove(accountId: string, companyId: string): Promise<void> {
        const account = await this.findOne(accountId, companyId);

        account.deletedAt = new Date();
        await this.accountRepository.save(account);
    }

    /**
     * Get active accounts for a company
     */
    async findActive(companyId: string): Promise<CompanyAccount[]> {
        return this.accountRepository.findActiveByCompanyId(companyId);
    }
}
