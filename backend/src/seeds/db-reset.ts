/**
 * Database Reset / Clean Script
 * 
 * Drops all tables and recreates them from entities
 * Used before running seeds to ensure clean state
 * 
 * Usage:
 *   npm run db:reset
 */

import 'reflect-metadata';
import * as dotenv from 'dotenv';
dotenv.config({ path: '../.env' });
import { DataSource } from 'typeorm';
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
 * Main database reset function
 */
async function resetDatabase(): Promise<void> {
  console.log('\n🗑️  DATABASE RESET UTILITY\n');
  console.log('═'.repeat(60));
  console.log('Warning: This will DROP ALL TABLES and recreate them');
  console.log('═'.repeat(60) + '\n');

  let dataSource: DataSource | null = null;

  try {
    // Initialize database
    logWithTime('Connecting to database...');
    dataSource = await initializeDatabase();
    console.log('✅ Database connected\n');

    // Show current tables
    const tables = await dataSource.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
    );

    if (tables.length > 0) {
      logWithTime(`Found ${tables.length} existing tables to drop:`);
      tables.forEach((t: { tablename: string }) => console.log(`   - ${t.tablename}`));
      console.log();
    }

    // Drop all tables
    logWithTime('Dropping all tables...');
    await dataSource.dropDatabase();
    console.log('✅ All tables dropped\n');

    // Recreate schema
    logWithTime('Recreating schema from entities...');
    await dataSource.synchronize(true);
    console.log('✅ Schema recreated\n');

    // Verify tables were created
    const newTables = await dataSource.query(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public'`
    );

    logWithTime(`Schema ready with ${newTables.length} tables:`);
    newTables.forEach((t: { tablename: string }) => console.log(`   - ${t.tablename}`));

    console.log('\n✅ Database reset completed successfully\n');
    console.log('Next step: Run seed with "npm run seed:phase1"\n');

  } catch (error) {
    console.error('\n❌ Database reset failed:', error);
    process.exit(1);
  } finally {
    if (dataSource && dataSource.isInitialized) {
      logWithTime('Closing database connection...');
      await dataSource.destroy();
    }
  }
}

// Execute reset
resetDatabase().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
