import 'reflect-metadata';
import * as dotenv from 'dotenv';
import { DataSource } from 'typeorm';
import { v4 as uuidv4 } from 'uuid';
import { User, UserRole } from './modules/user/domain/user.entity';
import { Seller } from './modules/seller/domain/seller.entity';
import { Person } from './modules/person/domain/person.entity';
import { Company } from './modules/company/domain/company.entity';
import { Unit, UnitDimension } from './modules/unit/domain/unit.entity';
import { Customer } from './modules/customer/domain/customer.entity';
import { Product } from './modules/product/domain/product.entity';
import { Category } from './modules/category/domain/category.entity';
import { Transaction } from './modules/transaction/domain/transaction.entity';
import { DebtCommitment } from './modules/transaction/domain/debt-commitment.entity';
import { Ledger } from './modules/transaction/domain/ledger.entity';

// Load environment variables
dotenv.config();

/**
 * Database Seed Script
 * Creates initial data for the application
 */
async function seed() {
  console.log('🌱 Starting database seed...');

  // Create database connection
  const dataSource = new DataSource({
    type: 'postgres',
    host: process.env.DATABASE_HOST || 'localhost',
    port: parseInt(process.env.DATABASE_PORT || '5432'),
    username: process.env.DATABASE_USER || 'postgres',
    password: process.env.DATABASE_PASSWORD || 'postgres',
    database: process.env.DATABASE_NAME || 'sales-ayg',
    entities: [Person, User, Seller, Company, Unit, Customer, Product, Category, Transaction, DebtCommitment, Ledger],
    synchronize: true,
  });

  try {
    // Initialize connection
    await dataSource.initialize();
    console.log('✅ Database connection established');

    // Get repositories
    const userRepository = dataSource.getRepository(User);
    const sellerRepository = dataSource.getRepository(Seller);
    const personRepository = dataSource.getRepository(Person);
    const unitRepository = dataSource.getRepository(Unit);
    const productRepository = dataSource.getRepository(Product);
    const categoryRepository = dataSource.getRepository(Category);
    const customerRepository = dataSource.getRepository(Customer);
    // Add any other repositories you want to clear

    // clean database tables before seeding
    console.log('🧹  Clearing existing data...');
    try {
      // Use TRUNCATE CASCADE to handle foreign key constraints
      await dataSource.query(`
        TRUNCATE TABLE "products" CASCADE;
        TRUNCATE TABLE "categories" CASCADE;
        TRUNCATE TABLE "units" CASCADE;
        TRUNCATE TABLE "customers" CASCADE;
        TRUNCATE TABLE "sellers" CASCADE;
        TRUNCATE TABLE "people" CASCADE;
        TRUNCATE TABLE "users" CASCADE;
      `);
      console.log('🧹  Tables emptied');
    } catch (error) {
      console.log('ℹ️  Some tables may be empty already, continuing...');
    }

    // Create admin user
    const existingAdmin = await userRepository.findOne({
      where: { userName: 'admin' },
      relations: ['person'],
    });

    if (existingAdmin) {
      // Enforce known dev credential
      if (existingAdmin.pass !== '098098') {
        existingAdmin.pass = '098098';
        await userRepository.save(existingAdmin);
        console.log('✅ Admin password normalized to 098098');
      } else {
        console.log('⚠️  Admin user already exists with correct password');
      }
    } else {
      // create person record for admin
      const adminPerson = personRepository.create({
        id: uuidv4(),
        firstName: 'Administrador',
        lastName: 'de Sistema',
        documentType: null,
        documentNumber: '11.111.111-1',
      });
      await personRepository.save(adminPerson);

      // Create admin user linked to person
      const adminUser = userRepository.create({
        id: uuidv4(),
        userName: 'admin',
        pass: '098098', // Plain text password (no hashing as per current auth.service.ts)
        mail: 'admin@ayg.cl',
        rol: UserRole.ADMIN,
        person: adminPerson,
      });

      await userRepository.save(adminUser);
      console.log('✅ Admin user created successfully');
      console.log('   Username: admin');
      console.log('   Password: 098098');
      console.log('   Email: admin@ayg.cl');
      console.log('   Role: ADMIN');
      console.log('   Linked person DNI: 11.111.111-1');
    }

    // Create seller users
    const existingSellers = await userRepository.find({
      where: { rol: UserRole.SELLER },
    });

    const sellersData = [
      {
        firstName: 'Carlos',
        lastName: 'Muñoz González',
        documentNumber: '18.456.789-3',
        userName: 'seller',
        email: 'seller@ayg.cl',
      },
      {
        firstName: 'Patricia',
        lastName: 'Silva Rodríguez',
        documentNumber: '16.234.567-K',
        userName: 'seller1',
        email: 'patriciasilva@ayg.cl',
      },
      {
        firstName: 'Diego',
        lastName: 'Martínez López',
        documentNumber: '19.876.543-2',
        userName: 'seller2',
        email: 'diego.martinez@ayg.cl',
      },
    ];

    if (existingSellers.length === 0) {
      for (const sellerData of sellersData) {
        // create person record for seller
        const sellerPerson = personRepository.create({
          id: uuidv4(),
          firstName: sellerData.firstName,
          lastName: sellerData.lastName,
          documentType: null,
          documentNumber: sellerData.documentNumber,
        });
        await personRepository.save(sellerPerson);

        // Create seller user linked to person
        const sellerUser = userRepository.create({
          id: uuidv4(),
          userName: sellerData.userName,
          pass: '098098', // Plain text password (no hashing as per current auth.service.ts)
          mail: sellerData.email,
          rol: UserRole.SELLER,
          person: sellerPerson,
        });

        await userRepository.save(sellerUser);
      }
      console.log(`✅ Created ${sellersData.length} seller users successfully`);
      for (let i = 0; i < sellersData.length; i++) {
        console.log(`   Seller ${i + 1}: ${sellersData[i].userName} (${sellersData[i].firstName} ${sellersData[i].lastName})`);
      }
    } else {
      console.log(`⚠️  Seller users already exist (${existingSellers.length} sellers), skipping creation`);
    }

    // Create sellers with commission data
    const allSellers = await sellerRepository.find();
    if (allSellers.length === 0) {
      // Get all users with SELLER role
      const sellerUsers = await userRepository.find({
        where: { rol: UserRole.SELLER },
        relations: ['person'],
      });

      const commissionData = [
        { commissionPercentage: 8.5 },  // Carlos Muñoz
        { commissionPercentage: 10.0 }, // Patricia Silva
        { commissionPercentage: 7.5 },  // Diego Martínez
      ];

      for (let i = 0; i < sellerUsers.length; i++) {
        const commissionInfo = commissionData[i] || { commissionPercentage: 5.0 };
        const seller = sellerRepository.create({
          id: uuidv4(),
          user: sellerUsers[i],
          commissionPercentage: commissionInfo.commissionPercentage,
          commissionHistory: [
            {
              date: new Date().toISOString(),
              oldCommission: 0,
              newCommission: commissionInfo.commissionPercentage,
              change: commissionInfo.commissionPercentage,
            },
          ],
        });
        await sellerRepository.save(seller);
        console.log(`   ✅ ${sellerUsers[i].person?.firstName} ${sellerUsers[i].person?.lastName} - Commission: ${commissionInfo.commissionPercentage}%`);
      }
      console.log(`✅ Created ${sellerUsers.length} seller commission profiles`);
    } else {
      console.log(`⚠️  Sellers commission profiles already exist (${allSellers.length} sellers), skipping creation`);
    }

    // Create base units if they don't exist
    const existingUnits = await unitRepository.find();
    if (existingUnits.length === 0) {
      const units = [
        // Mass units
        {
          id: uuidv4(),
          name: 'Kilogramo',
          symbol: 'kg',
          dimension: UnitDimension.MASS,
          conversionFactor: 1,
          allowDecimals: true,
          isBase: true,
          active: true,
        },
        {
          id: uuidv4(),
          name: 'Gramo',
          symbol: 'g',
          dimension: UnitDimension.MASS,
          conversionFactor: 0.001,
          allowDecimals: true,
          isBase: false,
          active: true,
        },
        {
          id: uuidv4(),
          name: 'Tonelada',
          symbol: 't',
          dimension: UnitDimension.MASS,
          conversionFactor: 1000,
          allowDecimals: false,
          isBase: false,
          active: true,
        },
        // Volume units
        {
          id: uuidv4(),
          name: 'Litro',
          symbol: 'l',
          dimension: UnitDimension.VOLUME,
          conversionFactor: 1,
          allowDecimals: true,
          isBase: true,
          active: true,
        },
        {
          id: uuidv4(),
          name: 'Mililitro',
          symbol: 'ml',
          dimension: UnitDimension.VOLUME,
          conversionFactor: 0.001,
          allowDecimals: true,
          isBase: false,
          active: true,
        },
        // Count units
        {
          id: uuidv4(),
          name: 'Unidad',
          symbol: 'un',
          dimension: UnitDimension.COUNT,
          conversionFactor: 1,
          allowDecimals: false,
          isBase: true,
          active: true,
        },
        {
          id: uuidv4(),
          name: 'Docena',
          symbol: 'doc',
          dimension: UnitDimension.COUNT,
          conversionFactor: 12,
          allowDecimals: false,
          isBase: false,
          active: true,
        },
        {
          id: uuidv4(),
          name: 'Saco',
          symbol: 'saco',
          dimension: UnitDimension.COUNT,
          conversionFactor: 1,
          allowDecimals: false,
          isBase: true,
          active: true,
        },
      ];

      for (const unitData of units) {
        const unit = unitRepository.create(unitData);
        await unitRepository.save(unit);
      }
      console.log(`✅ Created ${units.length} base units`);
    } else {
      console.log(`⚠️  Units already exist (${existingUnits.length} units), skipping creation`);
    }

    // create two industry-related categories if missing
    const existingCats = await categoryRepository.find();
    if (existingCats.length === 0) {
      const riceCat = categoryRepository.create({
        name: 'Arroces',
        isActive: true,
      });
      const polishedCat = categoryRepository.create({
        name: 'Arroz Pulido',
        isActive: true,
      });
      await categoryRepository.save(riceCat);
      await categoryRepository.save(polishedCat);
      console.log('✅ Created 2 seed categories for rice business');
    }

    // -----------------------------------------------------------------
    // Seed some customers (each customer is paired with a Person)
    const existingCustomers = await customerRepository.find();
    if (existingCustomers.length === 0) {
      const customersData = [
        {
          firstName: 'Roberto',
          lastName: 'González',
          documentNumber: '12.345.678-9',
          creditLimit: 500000,
          currentBalance: 0,
          paymentTermsDays: 30,
        },
        {
          firstName: 'María',
          lastName: 'Pérez',
          documentNumber: '98.765.432-1',
          creditLimit: 250000,
          currentBalance: 0,
          paymentTermsDays: 15,
        },
        {
          firstName: 'Jorge',
          lastName: 'Flores',
          documentNumber: '11.222.333-4',
          creditLimit: 750000,
          currentBalance: 0,
          paymentTermsDays: 45,
        },
        {
          firstName: 'Ana',
          lastName: 'López',
          documentNumber: '22.333.444-5',
          creditLimit: 100000,
          currentBalance: 0,
          paymentTermsDays: 30,
        },
      ];

      for (const cust of customersData) {
        const pid = uuidv4();
        const person = personRepository.create({
          id: pid,
          firstName: cust.firstName,
          lastName: cust.lastName,
          documentType: null,
          documentNumber: cust.documentNumber,
        });
        await personRepository.save(person);

        const customer = customerRepository.create({
          id: pid,
          person,
          creditLimit: cust.creditLimit,
          currentBalance: cust.currentBalance,
          paymentTermsDays: cust.paymentTermsDays,
        });
        await customerRepository.save(customer);
      }
      console.log('✅ Seeded 4 customers with corresponding persons');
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
