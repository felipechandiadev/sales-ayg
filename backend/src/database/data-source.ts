import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';

dotenv.config({ path: '../.env' });

/**
 * DataSource for the TypeORM CLI (migration:generate, migration:run, migration:revert).
 * The application uses the same connection settings through AppModule; only the
 * schema source differs: migrations here, never synchronize.
 */
export default new DataSource({
  type: 'postgres',
  host: process.env.DATABASE_HOST || 'localhost',
  port: parseInt(process.env.DATABASE_PORT || '5432'),
  username: process.env.DATABASE_USER || 'postgres',
  password: process.env.DATABASE_PASSWORD || 'postgres',
  database: process.env.DATABASE_NAME || 'sales-ayg',
  entities: ['src/modules/**/domain/*.entity.ts'],
  migrations: ['src/database/migrations/*.ts'],
  synchronize: false,
});
