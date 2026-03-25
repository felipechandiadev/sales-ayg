/**
 * Seed Phase 1 Orchestrator
 * 
 * Modern seed system with modular phases
 * 
 * Usage:
 *   npm run seed:phase1
 */

import 'reflect-metadata';
import 'dotenv/config';
import { DataSource } from 'typeorm';
import { ReportGenerator } from './report';
import { seedPhase1 } from './base-data.seed';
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
 * Main seed orchestrator
 */
async function orchestrateSeed(): Promise<void> {
  console.log('\n🌱 SEED ORCHESTRATOR - PHASE 1\n');

  const reportGenerator = new ReportGenerator();
  let dataSource: DataSource | null = null;

  try {
    // Initialize database
    logWithTime('Initializing database connection...');
    dataSource = await initializeDatabase();
    console.log('✅ Database connection established\n');

    // Execute Phase 1
    console.log('═'.repeat(60));
    console.log('PHASE 1: BASE DATA GENERATION');
    console.log('═'.repeat(60));
    console.log('');

    const phaseStartTime = Date.now();

    try {
      const phase1Result = await seedPhase1(dataSource);

      const phaseDuration = Date.now() - phaseStartTime;

      reportGenerator.recordPhaseCompletion('Phase 1: Base Data', {
        Companies: 1,
        'Admin Users': phase1Result.admins.length,
        'Sellers with Users': phase1Result.sellers.length,
        'Customers': phase1Result.customers.length,
        'Products': phase1Result.products.length,
        'Units': phase1Result.units.length,
        'Categories': phase1Result.categories.length,
        'Chart of Accounts': 40,
      }, phaseDuration);

    } catch (error: any) {
      const phaseDuration = Date.now() - phaseStartTime;
      reportGenerator.recordPhaseFailure(
        'Phase 1: Base Data',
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
    console.error('\n❌ Seed execution failed:', error);
    process.exit(1);
  } finally {
    if (dataSource && dataSource.isInitialized) {
      await dataSource.destroy();
      logWithTime('Database connection closed');
    }
  }
}

// Run orchestrator
orchestrateSeed().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
