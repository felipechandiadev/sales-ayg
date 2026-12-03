/**
 * Seed orchestrator: one entry point for every seed profile.
 *
 * Profiles:
 *   base     (default) Full base data: companies, users, sellers, customers,
 *            catalog, chart of accounts and sample transactions.
 *   minimal  Small set of base records, for quick local setup.
 *
 * Usage:
 *   npm run seed                       # base profile
 *   npm run seed:minimal               # minimal profile
 *   npm run seed -- --profile=minimal  # equivalent
 *
 * Connects with synchronize: false. Run `npm run db:reset` first for a clean
 * database; the seed never changes the schema.
 */

import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config({ path: '../.env' });
import { DataSource } from 'typeorm';
import { ReportGenerator } from './report';
import { seedPhase1 } from './base-data.seed';
import { seedMinimal } from './minimal.seed';
import { logWithTime } from './utils';

type Profile = 'base' | 'minimal';

function parseProfile(argv: string[]): Profile {
  const arg = argv.find((a) => a.startsWith('--profile='));
  const value = arg ? arg.split('=')[1] : 'base';
  if (value !== 'base' && value !== 'minimal') {
    throw new Error(`Unknown seed profile "${value}". Use base or minimal.`);
  }
  return value;
}

async function initializeDatabase(): Promise<DataSource> {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    username: process.env.DATABASE_USER || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
    database: process.env.DATABASE_NAME || 'sales-ayg',
    entities: ['src/modules/**/domain/*.entity.ts'],
    synchronize: false,
    logging: false,
  });

  await dataSource.initialize();
  return dataSource;
}

async function runProfile(profile: Profile, dataSource: DataSource, reportGenerator: ReportGenerator): Promise<void> {
  const phaseStartTime = Date.now();
  try {
    if (profile === 'minimal') {
      const result = await seedMinimal(dataSource);
      reportGenerator.recordPhaseCompletion('Minimal Seed: Base Data', {
        Company: 1,
        'Admin Users': result.admins.length,
        Sellers: result.sellers.length,
        Customers: result.customers.length,
        Products: result.products.length,
        Units: result.units.length,
        Categories: result.categories.length,
        'Chart of Accounts': result.accountsCount,
      }, Date.now() - phaseStartTime);
    } else {
      const result = await seedPhase1(dataSource);
      reportGenerator.recordPhaseCompletion('Phase 1: Base Data', {
        Companies: 1,
        'Admin Users': result.admins.length,
        'Sellers with Users': result.sellers.length,
        Customers: result.customers.length,
        Products: result.products.length,
        Units: result.units.length,
        Categories: result.categories.length,
        'Chart of Accounts': 40,
      }, Date.now() - phaseStartTime);
    }
  } catch (error: unknown) {
    reportGenerator.recordPhaseFailure(
      profile === 'minimal' ? 'Minimal Seed: Base Data' : 'Phase 1: Base Data',
      error instanceof Error ? error : new Error(String(error)),
      Date.now() - phaseStartTime,
    );
    throw error;
  }
}

async function orchestrateSeed(): Promise<void> {
  const profile = parseProfile(process.argv);
  console.log(`\n🌱 SEED ORCHESTRATOR - ${profile.toUpperCase()} PROFILE\n`);

  const reportGenerator = new ReportGenerator();
  let dataSource: DataSource | null = null;

  try {
    logWithTime('Initializing database connection...');
    dataSource = await initializeDatabase();
    console.log('✅ Database connection established\n');

    await runProfile(profile, dataSource, reportGenerator);

    const report = reportGenerator.generateReport();
    reportGenerator.printReport(report);

    if (dataSource.isInitialized) {
      const fs = await import('fs');
      const reportPath = `./seed-report-${Date.now()}.json`;
      fs.writeFileSync(reportPath, reportGenerator.exportJSON(report));
      console.log(`📄 Report saved to: ${reportPath}\n`);
    }
  } catch (error) {
    console.error('\n❌ Seed execution failed:', error);
    process.exit(1);
  } finally {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
      logWithTime('Database connection closed');
    }
  }
}

orchestrateSeed().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
