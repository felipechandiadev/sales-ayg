import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { Person } from './modules/person/domain/person.entity';
import { User } from './modules/user/domain/user.entity';
import { Customer } from './modules/customer/domain/customer.entity';
import { Transaction } from './modules/transaction/domain/transaction.entity';
import { DebtCommitment } from './modules/transaction/domain/debt-commitment.entity';
import { Ledger } from './modules/transaction/domain/ledger.entity';

dotenv.config();

async function verify() {
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    username: process.env.DATABASE_USER || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
    database: process.env.DATABASE_NAME || 'sales-ayg',
    entities: [Person, User, Customer, Transaction, DebtCommitment, Ledger],
    synchronize: false,
  });

  try {
    await dataSource.initialize();
    console.log('✅ Connected to database\n');

    const queryRunner = dataSource.createQueryRunner();
    
    // Count by type
    const byType = await queryRunner.query(`
      SELECT type, COUNT(*) as count 
      FROM transactions 
      GROUP BY type
    `);
    
    console.log('📊 Transactions by type:');
    console.table(byType);
    
    // Get total count
    const totalResult = await queryRunner.query(`SELECT COUNT(*) as total FROM transactions`);
    console.log(`\n📈 Total transactions in database: ${totalResult[0].total}`);
    
    // Get SALE_ORDER count specifically
    const saleOrderResult = await queryRunner.query(`
      SELECT COUNT(*) as count 
      FROM transactions 
      WHERE type = 'SALE_ORDER'
    `);
    
    console.log(`\n🧾 SALE_ORDER transactions: ${saleOrderResult[0].count}`);
    
    // Get sample SALE_ORDER records
    const samples = await queryRunner.query(`
      SELECT 
        t.id,
        t."documentNumber",
        t.type,
        t.status,
        t.amount,
        t."customerId",
        t."createdAt"
      FROM transactions t
      WHERE t.type = 'SALE_ORDER'
      ORDER BY t."createdAt" DESC
      LIMIT 5
    `);
    
    if (samples.length > 0) {
      console.log('\n📝 Sample SALE_ORDER records:');
      samples.forEach((tx: { documentNumber: string; status: string; amount: number }, i: number) => {
        console.log(`${i + 1}. ${tx.documentNumber} | Status: ${tx.status} | Amount: ${tx.amount}`);
      });
    }
    
    await queryRunner.release();
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await dataSource.destroy();
  }
}

verify();
