/**
 * Minimal Seed Orchestrator
 * 
 * Lightweight seeding: 1 company, 1 admin, 5 units, 4 categories, 4 products, 2 sellers, 4 customers (2 per seller), 8 accounts
 * 
 * Usage:
 *   npm run seed:minimal
 */

import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { ReportGenerator } from './report';
import { seedMinimal } from './minimal.seed';
import { logWithTime } from './utils';

/**
 * Initialize TypeORM DataSource
 */
async function initializeDatabase(): Promise<DataSource> {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    username: process.env.DATABASE_USER || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
    database: process.env.DATABASE_NAME || 'sales-ayg',
    entities: [
      'src/modules/**/domain/*.entity.ts',
    ],
    synchronize: false,
    logging: false,
  });

  await dataSource.initialize();
  return dataSource;
}

/**
 * Main minimal seed orchestrator
 */
async function orchestrateMinimalSeed(): Promise<void> {
  console.log('\n🌱 MINIMAL SEED ORCHESTRATOR\n');

  const reportGenerator = new ReportGenerator();
  let dataSource: DataSource | null = null;

  try {
    // Initialize database
    logWithTime('Initializing database connection...');
    dataSource = await initializeDatabase();
    console.log('✅ Database connection established\n');

    // Execute Minimal Seed
    console.log('═'.repeat(60));
    console.log('MINIMAL SEED: LIGHTWEIGHT DATA GENERATION');
    console.log('═'.repeat(60));
    console.log('');

    const phaseStartTime = Date.now();

    try {
      const minimalResult = await seedMinimal(dataSource);

      const phaseDuration = Date.now() - phaseStartTime;

      reportGenerator.recordPhaseCompletion('Minimal Seed: Base Data', {
        Company: 1,
        'Admin Users': minimalResult.admins.length,
        'Sellers': minimalResult.sellers.length,
        'Customers': minimalResult.customers.length,
        'Products': minimalResult.products.length,
        'Units': minimalResult.units.length,
        'Categories': minimalResult.categories.length,
        'Chart of Accounts': minimalResult.accountsCount,
      }, phaseDuration);

    } catch (error: any) {
      const phaseDuration = Date.now() - phaseStartTime;
      reportGenerator.recordPhaseFailure(
        'Minimal Seed: Base Data',
        error instanceof Error ? error : new Error(String(error)),
        phaseDuration,
      );
      throw error;
    }

    // Generate report
    const report = reportGenerator.generateReport();
    reportGenerator.printReport(report);

    // Save report
    if (dataSource && dataSource.isInitialized) {
      const fs = await import('fs');
      const reportPath = `./seed-report-${Date.now()}.json`;
      fs.writeFileSync(reportPath, reportGenerator.exportJSON(report));
      console.log(`📄 Report saved to: ${reportPath}\n`);
    }

  } catch (error) {
    console.error('\n❌ Minimal Seed failed:', error);
    process.exit(1);
  } finally {
    // Close database connection
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
    }
  }
}

// Run the orchestrator
orchestrateMinimalSeed();
