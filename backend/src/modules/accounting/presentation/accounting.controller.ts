import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
  Logger,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { AccountingService } from '../application/accounting.service';
import { CreateJournalEntryDto } from '../application/dto/create-journal-entry.dto';

@Controller('accounting')
@UseGuards(JwtAuthGuard)
export class AccountingController {
  private readonly logger = new Logger(AccountingController.name);

  constructor(private readonly accountingService: AccountingService) {}

  @Post('init')
  async initializePlan() {
    this.logger.log('POST /accounting/init called');
    try {
      const result = await this.accountingService.initializePlanOfAccounts();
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
    return this.accountingService.createJournalEntry(dto);
  }

  @Get('accounts')
  async getAllAccounts() {
    this.logger.log('GET /accounting/accounts called');
    this.logger.debug('Request authenticated via JWT guard');
    try {
      const accounts = await this.accountingService.getAllAccounts();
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
    const balance = await this.accountingService.getAccountBalance(accountId);
    return { accountId, balance };
  }

  @Get('journal-entries/:referenceType/:referenceId')
  async getEntriesByReference(
    @Param('referenceType') referenceType: string,
    @Param('referenceId') referenceId: string,
  ) {
    this.logger.log(`GET /accounting/journal-entries/${referenceType}/${referenceId} called`);
    return this.accountingService.getEntryByReference(referenceType, referenceId);
  }
}
