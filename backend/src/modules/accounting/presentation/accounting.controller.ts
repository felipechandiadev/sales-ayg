import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { JwtAuthGuard } from '../../../shared/guards/jwt-auth.guard';
import { AccountingService } from '../application/accounting.service';
import { CreateJournalEntryDto } from '../application/dto/create-journal-entry.dto';

@Controller('accounting')
@UseGuards(JwtAuthGuard)
export class AccountingController {
  constructor(private readonly accountingService: AccountingService) {}

  @Post('init')
  async initializePlan() {
    return this.accountingService.initializePlanOfAccounts();
  }

  @Post('journal-entry')
  async createJournalEntry(@Body() dto: CreateJournalEntryDto) {
    return this.accountingService.createJournalEntry(dto);
  }

  @Get('accounts')
  async getAllAccounts() {
    return this.accountingService.getAllAccounts();
  }

  @Get('accounts/:accountId/balance')
  async getAccountBalance(@Param('accountId') accountId: string) {
    const balance = await this.accountingService.getAccountBalance(accountId);
    return { accountId, balance };
  }

  @Get('journal-entries/:referenceType/:referenceId')
  async getEntriesByReference(
    @Param('referenceType') referenceType: string,
    @Param('referenceId') referenceId: string,
  ) {
    return this.accountingService.getEntryByReference(referenceType, referenceId);
  }
}
