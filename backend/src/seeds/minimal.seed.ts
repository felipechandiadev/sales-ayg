/**
 * MINIMAL SEED - Lightweight test data for development
 * 
 * Creates foundational data with essentials only:
 * - 1 Empresa (AYG)
 * - 1 Admin User (admin/098098)
 * - 5 Unidades
 * - 4 Categorías
 * - 4 Productos
 * - 2 Vendedores (con 8.5% y 10% comisión)
 * - 4 Clientes (2 asignados a cada vendedor)
 * - 8 Cuentas Contables (Chart of Accounts completo)
 * 
 * Reutiliza utilidades del seed base
 */

import { COMMISSION_TABLES, seedCommissionData } from './commissions.seed';
import { hashPassword } from '../shared/utils/password.util';
import { DataSource } from 'typeorm';
import { Company } from '../modules/company/domain/company.entity';
import { Person, PersonType, DocumentType } from '../modules/person/domain/person.entity';
import { User, UserRole } from '../modules/user/domain/user.entity';
import { Customer } from '../modules/customer/domain/customer.entity';
import { Seller } from '../modules/seller/domain/seller.entity';
import { Product } from '../modules/product/domain/product.entity';
import { Category } from '../modules/category/domain/category.entity';
import { Unit, UnitDimension } from '../modules/unit/domain/unit.entity';
import { Account } from '../modules/accounting/domain/account.entity';
import {
  generateRUT,
  generateEmail,
  generatePhoneNumber,
  generateAddress,
  generateCreditLimit,
  generatePaymentTerms,
  logWithTime,
} from './utils';

export async function seedMinimal(dataSource: DataSource) {
  console.log('\n📦 MINIMAL SEED: BASE DATA GENERATION\n');

  try {
    // Clean database tables before seeding
    logWithTime('🧹 Cleaning existing data...');
    const queryRunner = dataSource.createQueryRunner();
    try {
      // Disable all foreign key constraints temporarily
      await queryRunner.query('SET session_replication_role = REPLICA;');
      
      // Delete in dependency order (children before parents)
      const tables = [
        'notifications',
        ...COMMISSION_TABLES,
        'payments',
        'journal_entries',
        'ledger',
        'debt_commitments',
        'media',
        'transactions',
        'document_number_sequences',
        'quotation_transformations',
        'company_accounts',
        'accounts',
        'products',
        'sellers',
        'customers',
        'users',
        'persons',
        'people',
        'categories',
        'units',
        'companies',
      ];
      
      for (const table of tables) {
        try {
          await queryRunner.query(`DELETE FROM "${table}";`);
          console.log(`  🗑️  Cleared: ${table}`);
        } catch (e) {
          // Table might not exist yet, that's ok
        }
      }
      
      // Re-enable foreign key constraints
      await queryRunner.query('SET session_replication_role = DEFAULT;');
      console.log('✅ Tables cleaned\n');
    } catch (error) {
      console.error('🔴 Cleanup failed:', error);
      throw error;
    } finally {
      await queryRunner.release();
    }

    // 1. Create Company
    logWithTime('Creating Company...');
    const company = await createCompanyMinimal(dataSource);
    console.log(`✅ Company created: ${company.razonSocial}\n`);

    // 2. Create Admin User
    logWithTime('Creating Admin User...');
    const admins = await createAdminUserMinimal(dataSource, company);
    console.log(`✅ Admin user created: admin/098098\n`);

    // 3. Create Units
    logWithTime('Creating Units (5x)...');
    const units = await createUnitsMinimal(dataSource);
    console.log(`✅ Units created: ${units.length}\n`);

    // 4. Create Categories
    logWithTime('Creating Categories (4x)...');
    const categories = await createCategoriesMinimal(dataSource);
    console.log(`✅ Categories created: ${categories.length}\n`);

    // 5. Create Products (only first 4)
    logWithTime('Creating Products (4x)...');
    const products = await createProductsMinimal(dataSource, categories, units);
    console.log(`✅ Products created: ${products.length}\n`);

    // 6. Create Sellers (2x)
    logWithTime('Creating Sellers (2x)...');
    const sellers = await createSellersMinimal(dataSource, company);
    console.log(`✅ Sellers created: ${sellers.length}\n`);

    logWithTime('Creating commission plan and goals...');
    const commissionData = await seedCommissionData(dataSource, sellers);
    console.log(`✅ Commission plans: ${commissionData.plans}, goals: ${commissionData.goals}\n`);

    // 7. Create Customers (4x - 2 per seller)
    logWithTime('Creating Customers (4x - 2 per seller)...');
    const customers = await createCustomersMinimal(dataSource, company, sellers);
    console.log(`✅ Customers created: ${customers.length}\n`);

    // 8. Create Chart of Accounts (8 cuentas MVP)
    logWithTime('Creating Chart of Accounts (8 accounts)...');
    const accountsCount = await createChartOfAccountsMinimal(dataSource);
    console.log(`✅ Chart of Accounts created: ${accountsCount} accounts\n`);

    return {
      company,
      admins,
      sellers,
      customers,
      products,
      units,
      categories,
      accountsCount,
    };
  } catch (error) {
    console.error('❌ Error during Minimal seeding:', error);
    throw error;
  }
}

async function createCompanyMinimal(dataSource: DataSource): Promise<Company> {
  const repo = dataSource.getRepository(Company);
  const company = repo.create({
    razonSocial: 'Aparicio y Garcia Ltda.',
    rut: '76.019.456-8',
    giro: 'Venta al por mayor de alimentos',
    direccionLegal: 'Panamericana Sur km 342, Parral, Chile',
    telefono: '+56227654321',
    emailCorporativo: 'info@aparicioygarcia.cl',
    bankAccounts: [],
  });
  return repo.save(company);
}

async function createAdminUserMinimal(dataSource: DataSource, company: Company): Promise<User[]> {
  const adminPerson = dataSource.getRepository(Person).create({
    type: PersonType.NATURAL,
    firstName: 'Administrador',
    lastName: 'Sistema',
    documentType: DocumentType.RUT,
    documentNumber: '11.111.111-1',
    email: 'admin@ayg.cl',
    phone: generatePhoneNumber(),
    address: generateAddress(),
  });
  await dataSource.getRepository(Person).save(adminPerson);

  const adminUser = dataSource.getRepository(User).create({
    userName: 'admin',
    mail: adminPerson.email!,
    pass: await hashPassword('098098'),
    rol: UserRole.ADMIN,
    person: adminPerson,
  });
  const savedAdmin = await dataSource.getRepository(User).save(adminUser);

  return [savedAdmin];
}

async function createUnitsMinimal(dataSource: DataSource): Promise<Unit[]> {
  const unitDefs = [
    { name: 'Kilogramo', symbol: 'kg', dimension: UnitDimension.MASS, factor: 1, isBase: true },
    { name: 'Saco 25kg', symbol: 'sk25', dimension: UnitDimension.MASS, factor: 25, isBase: false },
    { name: 'Saco 50kg', symbol: 'sk50', dimension: UnitDimension.MASS, factor: 50, isBase: false },
    { name: 'Tonelada', symbol: 't', dimension: UnitDimension.MASS, factor: 1000, isBase: false },
    { name: 'Unidad', symbol: 'u', dimension: UnitDimension.COUNT, factor: 1, isBase: true },
  ];

  const units: Unit[] = [];
  // Las unidades derivadas apuntan a la unidad base de su misma dimensión
  const baseUnitIdByDimension = new Map<UnitDimension, string>();
  for (const def of unitDefs) {
    const unit = dataSource.getRepository(Unit).create({
      baseUnitId: def.isBase ? null : baseUnitIdByDimension.get(def.dimension) ?? null,
      name: def.name,
      symbol: def.symbol,
      dimension: def.dimension,
      conversionFactor: def.factor,
      isBase: def.isBase,
      allowDecimals: true,
      active: true,
    });
    const saved = await dataSource.getRepository(Unit).save(unit);
    if (def.isBase) baseUnitIdByDimension.set(def.dimension, saved.id);
    units.push(saved);
  }
  return units;
}

async function createCategoriesMinimal(dataSource: DataSource): Promise<Category[]> {
  const categoryNames = [
    'Arroz Blanco',
    'Arroz Integral',
    'Arroz Especializado',
    'Subproductos',
  ];

  const categories: Category[] = [];
  for (const name of categoryNames) {
    const cat = dataSource.getRepository(Category).create({
      name,
      description: `Categoría de productos: ${name}`,
      isActive: true,
    });
    const saved = await dataSource.getRepository(Category).save(cat);
    categories.push(saved);
  }
  return categories;
}

async function createProductsMinimal(
  dataSource: DataSource,
  categories: Category[],
  units: Unit[],
): Promise<Product[]> {
  const unitMass = units[0]; // kg

  // Only first 4 products
  const productDefs = [
    { name: 'Arroz Blanco Premium', catIdx: 0, price: 1200 },
    { name: 'Arroz Blanco Extra', catIdx: 0, price: 1400 },
    { name: 'Arroz Integral Orgánico', catIdx: 1, price: 2000 },
    { name: 'Arroz Arborio', catIdx: 2, price: 2500 },
  ];

  const products: Product[] = [];
  for (let i = 0; i < productDefs.length; i++) {
    const def = productDefs[i];

    const prod = dataSource.getRepository(Product).create({
      name: def.name,
      description: `Producto: ${def.name}`,
      sku: `ARR-${String(i + 1).padStart(6, '0')}`,
      category: categories[def.catIdx],
      unit: unitMass,
      price: def.price,
      barcode: `8801234567${String(i).padStart(3, '0')}`,
      active: true,
    });
    const saved = await dataSource.getRepository(Product).save(prod);
    products.push(saved);
  }
  return products;
}

async function createSellersMinimal(dataSource: DataSource, company: Company): Promise<Seller[]> {
  const sellerDefs = [
    { firstName: 'Carlos', lastName: 'Muñoz', rut: '18.456.789-3', commission: 8.5 },
    { firstName: 'Patricia', lastName: 'Silva', rut: '16.234.567-K', commission: 10.0 },
  ];

  const sellers: Seller[] = [];
  const sellerPasswordHash = await hashPassword('098098');
  
  for (let i = 0; i < sellerDefs.length; i++) {
    const def = sellerDefs[i];

    const person = dataSource.getRepository(Person).create({
      type: PersonType.NATURAL,
      firstName: def.firstName,
      lastName: def.lastName,
      documentType: DocumentType.RUT,
      documentNumber: def.rut,
      email: generateEmail(`${def.firstName} ${def.lastName}`),
      phone: generatePhoneNumber(),
      address: generateAddress(),
    });
    await dataSource.getRepository(Person).save(person);

    const user = dataSource.getRepository(User).create({
      userName: `seller${i + 1}`,
      mail: person.email!,
      pass: sellerPasswordHash,
      rol: UserRole.SELLER,
      person,
    });
    const savedUser = await dataSource.getRepository(User).save(user);

    const seller = dataSource.getRepository(Seller).create({
      user: savedUser,
      commissionPercentage: def.commission,
    });
    const savedSeller = await dataSource.getRepository(Seller).save(seller);
    console.log(`   📊 ${def.firstName} ${def.lastName}: ${def.commission}% commission`);
    sellers.push(savedSeller);
  }

  return sellers;
}

async function createCustomersMinimal(
  dataSource: DataSource,
  company: Company,
  sellers: Seller[],
): Promise<Customer[]> {
  // Only 4 customers: 2 per seller
  const customerDefs = [
    { firstName: 'Juan', lastName: 'García García', sellerIdx: 0 },
    { firstName: 'María', lastName: 'López Rodríguez', sellerIdx: 0 },
    { firstName: 'Carlos', lastName: 'Martínez Flores', sellerIdx: 1 },
    { firstName: 'Ana', lastName: 'Pérez Morales', sellerIdx: 1 },
  ];

  const customers: Customer[] = [];

  for (let i = 0; i < customerDefs.length; i++) {
    const def = customerDefs[i];

    const person = dataSource.getRepository(Person).create({
      type: PersonType.COMPANY,
      businessName: `Empresa ${def.firstName} ${def.lastName}`,
      firstName: def.firstName,
      lastName: def.lastName,
      documentType: DocumentType.RUT,
      documentNumber: generateRUT(1000 + i),
      email: generateEmail(`${def.firstName} ${def.lastName}`),
      phone: generatePhoneNumber(),
      address: generateAddress(),
    });
    await dataSource.getRepository(Person).save(person);

    const assignedSeller = sellers[def.sellerIdx];

    const customer = dataSource.getRepository(Customer).create({
      id: person.id,
      person,
      creditLimit: generateCreditLimit(),
      currentBalance: 0,
      paymentTermsDays: generatePaymentTerms(),
      assignedSeller: assignedSeller,
    });
    const saved = await dataSource.getRepository(Customer).save(customer);
    customers.push(saved);
    console.log(`   👤 ${def.firstName} ${def.lastName} → ${assignedSeller.user.userName}`);
  }

  return customers;
}

async function createChartOfAccountsMinimal(dataSource: DataSource): Promise<number> {
  // Chart of Accounts - 8 MVP Accounts
  const accountDefs = [
    // MVP - Assets
    {
      code: '1.1.01',
      name: 'Cuentas por Cobrar - Clientes',
      type: 'ASSET',
      normalBalance: 'DEBIT',
      description: 'Dinero que los clientes deben a la empresa por ventas a crédito',
    },
    {
      code: '1.1.03',
      name: 'Depósitos en Banco',
      type: 'ASSET',
      normalBalance: 'DEBIT',
      description: 'Dinero en cuentas corrientes/vista en bancos',
    },
    {
      code: '1.1.04',
      name: 'Cheques por Cobrar',
      type: 'ASSET',
      normalBalance: 'DEBIT',
      description: 'Cheques de clientes a fecha sin cobrar',
    },

    // MVP - Liabilities
    {
      code: '2.1.01',
      name: 'IVA Débito Fiscal',
      type: 'LIABILITY',
      normalBalance: 'CREDIT',
      description: 'Obligación fiscal a pagar al SII (IVA 19%)',
    },
    {
      code: '2.2.01',
      name: 'Depósitos de Clientes',
      type: 'LIABILITY',
      normalBalance: 'CREDIT',
      description: 'Anticipos/depósitos recibidos de clientes (empresa debe)',
    },

    {
      code: '2.1.02',
      name: 'Comisiones por Pagar',
      type: 'LIABILITY',
      normalBalance: 'CREDIT',
      description: 'Comisiones aprobadas a vendedores pendientes de pago',
    },
    {
      code: '5.2.01',
      name: 'Comisiones de Ventas',
      type: 'EXPENSE',
      normalBalance: 'DEBIT',
      description: 'Gasto por comisiones de vendedores',
    },

    // MVP - Revenue
    {
      code: '4.1.01',
      name: 'Ventas',
      type: 'REVENUE',
      normalBalance: 'CREDIT',
      description: 'Ingresos por ventas (neto de IVA)',
    },

    // MVP - Expenses
  ];

  let created = 0;
  for (const def of accountDefs) {
    const account = dataSource.getRepository(Account).create({
      code: def.code,
      name: def.name,
      type: def.type as 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE',
      normalBalance: def.normalBalance as 'DEBIT' | 'CREDIT',
      balance: 0,
    });
    await dataSource.getRepository(Account).save(account);
    created++;
    console.log(`   📊 ${def.code} - ${def.name}`);
  }

  return created;
}
