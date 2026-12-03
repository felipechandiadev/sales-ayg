import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { InitializePlanOfAccountsService } from '../application/initialize-plan-of-accounts.service';
import { CreateJournalEntryService } from '../application/create-journal-entry.service';
import { GetAllAccountsService } from '../application/get-all-accounts.service';
import { GetAccountBalanceService } from '../application/get-account-balance.service';
import { GetEntryByReferenceService } from '../application/get-entry-by-reference.service';
import { GetLedgerEntriesService } from '../application/get-ledger-entries.service';
import { CreateJournalEntryDto } from '../application/dto/create-journal-entry.dto';
import { Roles } from '@shared/decorators/roles.decorator';
import { UserRole } from '@modules/user/domain/user.entity';

@Controller('accounting')
@Roles(UserRole.ADMIN)
@UseGuards(JwtAuthGuard)
export class AccountingController {
  private readonly logger = new Logger(AccountingController.name);

  constructor(
    private readonly initializePlanService: InitializePlanOfAccountsService,
    private readonly createJournalEntryService: CreateJournalEntryService,
    private readonly getAllAccountsService: GetAllAccountsService,
    private readonly getAccountBalanceService: GetAccountBalanceService,
    private readonly getEntryByReferenceService: GetEntryByReferenceService,
    private readonly getLedgerEntriesService: GetLedgerEntriesService,
  ) {}

  @Post('init')
  async initializePlan() {
    this.logger.log('POST /accounting/init called');
    try {
      const result = await this.initializePlanService.execute();
      this.logger.log(`Successfully initialized plan with ${result.length} accounts`);
      return result;
    } catch (error) {
      this.logger.error('Error initializing plan:', error);
      throw error;
    }
  }

  @Post('journal-entry')
  async createJournalEntry(@Body() dto: CreateJournalEntryDto) {
    this.logger.log('POST /accounting/journal-entry called');
    return this.createJournalEntryService.execute(dto);
  }

  @Get('accounts')
  async getAllAccounts() {
    this.logger.log('GET /accounting/accounts called');
    this.logger.debug('Request authenticated via JWT guard');
    try {
      const accounts = await this.getAllAccountsService.execute();
      this.logger.log(`Found ${accounts.length} accounts`);
      this.logger.debug(`Returning accounts: ${JSON.stringify(accounts.map(a => ({ id: a.id, code: a.code, name: a.name })))}`);
      return accounts;
    } catch (error) {
      this.logger.error('Error fetching accounts:', error);
      throw error;
    }
  }

  @Get('accounts/:accountId/balance')
  async getAccountBalance(@Param('accountId') accountId: string) {
    this.logger.log(`GET /accounting/accounts/${accountId}/balance called`);
    const balance = await this.getAccountBalanceService.execute(accountId);
    return { accountId, balance };
  }

  @Get('journal-entries/:referenceType/:referenceId')
  async getEntriesByReference(
    @Param('referenceType') referenceType: string,
    @Param('referenceId') referenceId: string,
  ) {
    this.logger.log(`GET /accounting/journal-entries/${referenceType}/${referenceId} called`);
    return this.getEntryByReferenceService.execute(referenceType, referenceId);
  }

  @Get('ledger-entries')
  async getLedgerEntries(
    @Query('accountCode') accountCode?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    this.logger.log('GET /accounting/ledger-entries called');
    this.logger.debug(`Filters: accountCode=${accountCode}, from=${from}, to=${to}`);
    try {
      const result = await this.getLedgerEntriesService.execute(
        accountCode,
        from ? new Date(from) : undefined,
        to ? new Date(to) : undefined,
        page ? Number(page) : undefined,
        limit ? Number(limit) : undefined,
      );
      this.logger.log(`Found ${result.count} ledger entries`);
      return result;
    } catch (error) {
      this.logger.error('Error fetching ledger entries:', error);
      throw error;
    }
  }
}
