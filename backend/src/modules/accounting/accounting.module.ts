import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Account } from './domain/account.entity';
import { JournalEntry } from './domain/journal-entry.entity';
import { AccountingService } from './application/accounting.service';
import { AccountRepository } from './infrastructure/account.repository';
import { JournalEntryRepository } from './infrastructure/journal-entry.repository';
import { AccountingController } from './presentation/accounting.controller';
import { AccountingListener } from './application/listeners/accounting.listener';

@Module({
  imports: [TypeOrmModule.forFeature([Account, JournalEntry])],
  providers: [
    AccountingService,
    AccountRepository,
    JournalEntryRepository,
    AccountingListener,
  ],
  controllers: [AccountingController],
  exports: [AccountingService, AccountRepository, JournalEntryRepository],
})
export class AccountingModule {}
