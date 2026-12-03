import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule } from '@nestjs/throttler';
import { LOGIN_THROTTLERS } from './modules/auth/infrastructure/login-throttle';
import { JwtAuthGuard } from './shared/guards/jwt-auth.guard';
import { RolesGuard } from './shared/guards/roles.guard';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { Person } from './modules/person/domain/person.entity';
import { User } from './modules/user/domain/user.entity';
import { Company } from './modules/company/domain/company.entity';
import { CompanyAccount } from './modules/company/domain/company-account.entity';
import { Unit } from './modules/unit/domain/unit.entity';
import { Customer } from './modules/customer/domain/customer.entity';
import { Product } from './modules/product/domain/product.entity';
import { Category } from './modules/category/domain/category.entity';
import { Transaction } from './modules/transaction/domain/transaction.entity';
import { DocumentNumberSequence } from './modules/transaction/domain/document-number-sequence.entity';
import { DebtCommitment } from './modules/transaction/domain/debt-commitment.entity';
import { Ledger } from './modules/transaction/domain/ledger.entity';
import { CashSettlement } from './modules/transaction/domain/cash-settlement.entity';

import { Seller } from './modules/seller/domain/seller.entity';
import { CommissionChange } from './modules/seller/domain/commission-change.entity';
import { SellerGoal } from './modules/seller/domain/seller-goal.entity';
import { CommissionPlan, CommissionTier } from './modules/seller/domain/commission-plan.entity';
import { CommissionStatement, CommissionStatementLine } from './modules/commission-statement/domain/commission-statement.entity';
import { Payment } from './modules/payments/domain/payment.entity';
import { Account } from './modules/accounting/domain/account.entity';
import { JournalEntry } from './modules/accounting/domain/journal-entry.entity';
import { Media } from './modules/media/domain/media.entity';
import { Notification } from './modules/notification/domain/notification.entity';
import { AuditLog } from './modules/audit/domain/audit-log.entity';
import { RefreshToken } from './modules/auth/domain/refresh-token.entity';
import { PersonModule } from './modules/person/person.module';
import { UserModule } from './modules/user/user.module';
import { RegionsModule } from './modules/regions/regions.module';
import { CompanyModule } from './modules/company/company.module';
import { UnitModule } from './modules/unit/unit.module';
import { CustomerModule } from './modules/customer/customer.module';
import { ProductModule } from './modules/product/product.module';
import { CategoryModule } from './modules/category/category.module';
import { TransactionModule } from './modules/transaction/transaction.module';
import { AuthModule } from './modules/auth/auth.module';
import { SellerModule } from './modules/seller/seller.module';
import { CommissionStatementModule } from './modules/commission-statement/commission-statement.module';
import { PaymentsModule } from './modules/payments/payments.module';
import { AccountingModule } from './modules/accounting/accounting.module';
import { MediaModule } from './modules/media/media.module';
import { NotificationModule } from './modules/notification/notification.module';
import { AuditModule } from './modules/audit/audit.module';
import { SharedModule } from './shared/shared.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '../.env' }),
    // Login limits. Applied only where a route opts in with @UseGuards(ThrottlerGuard).
    ThrottlerModule.forRoot(LOGIN_THROTTLERS),
    TypeOrmModule.forRoot({
      type: 'postgres',
      host: process.env.DATABASE_HOST || 'localhost',
      port: parseInt(process.env.DATABASE_PORT || '5432'),
      username: process.env.DATABASE_USER || 'postgres',
      password: process.env.DATABASE_PASSWORD || 'postgres',
      database: process.env.DATABASE_NAME || 'sales-ayg',
      entities: [
        Person,
        User,
        Company,
        CompanyAccount,
        Unit,
        Customer,
        Product,
        Category,
        Transaction,
        DocumentNumberSequence,
        DebtCommitment,
        Ledger,
        CashSettlement,
        Seller,
        CommissionChange,
        SellerGoal,
        CommissionPlan,
        CommissionTier,
        CommissionStatement,
        CommissionStatementLine,
        Payment,
        Account,
        JournalEntry,
        Media,
        Notification,
        RefreshToken,
        AuditLog,
      ],
      // Schema comes from migrations. DB_SYNCHRONIZE=true is only for local development
      // against a database without migration history.
      synchronize: process.env.DB_SYNCHRONIZE === 'true',
      migrations: [__dirname + '/database/migrations/*{.ts,.js}'],
      migrationsRun: process.env.RUN_MIGRATIONS === 'true',
      logging: process.env.NODE_ENV === 'development',
    }),
    EventEmitterModule.forRoot(),
    SharedModule,
    PersonModule,
    UserModule,
    RegionsModule,
    CompanyModule,
    UnitModule,
    CustomerModule,
    ProductModule,
    CategoryModule,
    TransactionModule,
    AuthModule,
    SellerModule,
    CommissionStatementModule,
    PaymentsModule,
    AccountingModule,
    MediaModule,
    NotificationModule,
    AuditModule,
  ],
  providers: [
    // Default-deny: every route needs a valid JWT unless marked @Public().
    { provide: APP_GUARD, useClass: JwtAuthGuard },
    // Then role checks for routes marked @Roles(...).
    { provide: APP_GUARD, useClass: RolesGuard },
  ],
})
export class AppModule {}
