import {
    Controller,
    Get,
    Post,
    Body,
    Patch,
    Param,
    Delete,
    ValidationPipe,
    HttpCode,
    HttpStatus,
} from '@nestjs/common';
import { CompanyAccountService } from '../application/company-account.service';
import { CreateCompanyAccountDTO } from '../application/dto/create-company-account.dto';
import { UpdateCompanyAccountDTO } from '../application/dto/update-company-account.dto';
import { CompanyAccount } from '../domain/company-account.entity';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('companies/:companyId/accounts')
@Roles(UserRole.ADMIN)
export class CompanyAccountController {
    constructor(private readonly accountService: CompanyAccountService) {}

    /**
     * POST /companies/:companyId/accounts
     * Create a new bank account for a company
     */
    @Post()
    @HttpCode(HttpStatus.CREATED)
    async create(
        @Param('companyId') companyId: string,
        @Body(ValidationPipe) createCompanyAccountDTO: CreateCompanyAccountDTO
    ): Promise<CompanyAccount> {
        return this.accountService.create(companyId, createCompanyAccountDTO);
    }

    /**
     * GET /companies/:companyId/accounts
     * Get all bank accounts for a company
     */
    @Get()
    async findAll(@Param('companyId') companyId: string): Promise<CompanyAccount[]> {
        return this.accountService.findByCompanyId(companyId);
    }

    /**
     * GET /companies/:companyId/accounts/active
     * Get active bank accounts for a company
     */
    @Get('active')
    async findActive(@Param('companyId') companyId: string): Promise<CompanyAccount[]> {
        return this.accountService.findActive(companyId);
    }

    /**
     * GET /companies/:companyId/accounts/:accountId
     * Get a specific bank account
     */
    @Get(':accountId')
    async findOne(
        @Param('companyId') companyId: string,
        @Param('accountId') accountId: string
    ): Promise<CompanyAccount> {
        return this.accountService.findOne(accountId, companyId);
    }

    /**
     * PATCH /companies/:companyId/accounts/:accountId
     * Update a bank account
     */
    @Patch(':accountId')
    async update(
        @Param('companyId') companyId: string,
        @Param('accountId') accountId: string,
        @Body(ValidationPipe) updateCompanyAccountDTO: UpdateCompanyAccountDTO
    ): Promise<CompanyAccount> {
        return this.accountService.update(accountId, companyId, updateCompanyAccountDTO);
    }

    /**
     * DELETE /companies/:companyId/accounts/:accountId
     * Delete (soft delete) a bank account
     */
    @Delete(':accountId')
    @HttpCode(HttpStatus.NO_CONTENT)
    async remove(
        @Param('companyId') companyId: string,
        @Param('accountId') accountId: string
    ): Promise<void> {
        await this.accountService.remove(accountId, companyId);
    }
}
