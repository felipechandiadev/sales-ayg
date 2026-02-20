import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { User, UserRole } from './modules/user/domain/user.entity';
import { Person } from './modules/person/domain/person.entity';
import { Company } from './modules/company/domain/company.entity';
import { Unit } from './modules/unit/domain/unit.entity';
import { Customer } from './modules/customer/domain/customer.entity';
import { Product } from './modules/product/domain/product.entity';
import { Transaction } from './modules/transaction/domain/transaction.entity';
import { DebtCommitment } from './modules/transaction/domain/debt-commitment.entity';
import { Ledger } from './modules/transaction/domain/ledger.entity';

/**
 * Database Seed Script
 * Creates initial data for the application
 */
async function seed() {
  console.log('🌱 Starting database seed...');

  // Create database connection
  const dataSource = new DataSource({
    type: 'mysql',
    host: 'localhost',
    port: 3306,
    username: 'root',
    password: 'redbull90',
    database: 'sales-ayg',
    entities: [Person, User, Company, Unit, Customer, Product, Transaction, DebtCommitment, Ledger],
    synchronize: true,
  });

  try {
    // Initialize connection
    await dataSource.initialize();
    console.log('✅ Database connection established');

    // Get User repository
    const userRepository = dataSource.getRepository(User);

    // Check if admin user already exists
    const existingAdmin = await userRepository.findOne({
      where: { userName: 'admin' },
    });

    if (existingAdmin) {
      console.log('⚠️  Admin user already exists, skipping creation');
    } else {
      // Create admin user
      const adminUser = userRepository.create({
        userName: 'admin',
        pass: '098098', // Plain text password (no hashing as per current auth.service.ts)
        mail: 'admin@ayg.cl',
        rol: UserRole.ADMIN,
      });

      await userRepository.save(adminUser);
      console.log('✅ Admin user created successfully');
      console.log('   Username: admin');
      console.log('   Password: 098098');
      console.log('   Email: admin@ayg.cl');
      console.log('   Role: ADMIN');
    }

    console.log('🎉 Seed completed successfully!');
  } catch (error) {
    console.error('❌ Error during seed:', error);
    throw error;
  } finally {
    // Close database connection
    if (dataSource.isInitialized) {
      await dataSource.destroy();
      console.log('✅ Database connection closed');
    }
  }
}

// Run seed
seed()
  .then(() => {
    console.log('✨ Seed script finished');
    process.exit(0);
  })
  .catch((error) => {
    console.error('💥 Seed script failed:', error);
    process.exit(1);
  });
