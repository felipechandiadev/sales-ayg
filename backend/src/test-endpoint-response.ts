import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { Person } from './modules/person/domain/person.entity';
import { User } from './modules/user/domain/user.entity';
import { Customer } from './modules/customer/domain/customer.entity';
import { Transaction } from './modules/transaction/domain/transaction.entity';
import { DebtCommitment } from './modules/transaction/domain/debt-commitment.entity';
import { Ledger } from './modules/transaction/domain/ledger.entity';
import { TransactionType } from './shared/enums/transaction.enums';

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

    const transactionRepo = dataSource.getRepository(Transaction);
    
    // Simulate what the endpoint returns
    const saleOrders = await transactionRepo.find({
      where: { type: TransactionType.SALE_ORDER },
      relations: ['customer', 'user'],
      order: { createdAt: 'DESC' },
    });
    
    console.log(`✅ Retrieved ${saleOrders.length} SALE_ORDER transactions with relations\n`);
    
    if (saleOrders.length > 0) {
      console.log('📋 Checking first transaction structure:');
      const tx = saleOrders[0];
      console.log('\nTransaction object keys:', Object.keys(tx));
      console.log('Customer:', tx.customer);
      console.log('Customer keys:', tx.customer ? Object.keys(tx.customer) : 'null');
      
      if (tx.customer) {
        console.log('\nCustomer.person:', tx.customer.person);
        console.log('Customer.person type:', typeof tx.customer.person);
        if (tx.customer.person) {
          console.log('Customer.person keys:', Object.keys(tx.customer.person));
          console.log('Customer.person.firstName:', tx.customer.person.firstName);
          console.log('Customer.person.businessName:', tx.customer.person.businessName);
        }
      }
      
      // Simulate JSON serialization (what gets sent to frontend)
      console.log('\n\n📤 JSON Serialized (what frontend receives):');
      const jsonStr = JSON.stringify(saleOrders[0], null, 2);
      console.log(jsonStr.substring(0, 1000) + (jsonStr.length > 1000 ? '...' : ''));
    }
    
  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await dataSource.destroy();
  }
}

verify();
