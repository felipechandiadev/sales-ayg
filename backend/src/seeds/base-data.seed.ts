/**
 * PHASE 1 - Base Data Seed (CORRECTED VERSION)
 * 
 * Creates foundational data with REAL entity property names
 */

import { DataSource } from 'typeorm';
import { Company } from '../modules/company/domain/company.entity';
import { CompanyAccount } from '../modules/company/domain/company-account.entity';
import { Person, PersonType, DocumentType, PersonBankAccount, BankName, AccountTypeName } from '../modules/person/domain/person.entity';
import { User, UserRole } from '../modules/user/domain/user.entity';
import { Customer } from '../modules/customer/domain/customer.entity';
import { Seller } from '../modules/seller/domain/seller.entity';
import { Product } from '../modules/product/domain/product.entity';
import { Category } from '../modules/category/domain/category.entity';
import { Unit, UnitDimension } from '../modules/unit/domain/unit.entity';
import { Account } from '../modules/accounting/domain/account.entity';
import {
  generateSellerNames,
  generateCustomerNames,
  generateBusinessNames,
  generateRUT,
  generateEmail,
  generatePhoneNumber,
  generateAddress,
  generateCreditLimit,
  generatePaymentTerms,
  generateCommissionPercentage,
  generateProductPrice,
  generateUUID,
  logWithTime,
} from './utils';

export async function seedPhase1(dataSource: DataSource) {
  console.log('\n📦 PHASE 1: BASE DATA GENERATION\n');

  try {
    // Clean database tables before seeding
    logWithTime('🧹 Cleaning existing data...');
    const queryRunner = dataSource.createQueryRunner();
    try {
      // Disable all foreign key constraints temporarily
      await queryRunner.query('SET session_replication_role = REPLICA;');
      
      // Delete all data from tables
      const tables = [
        'accounts', 'products', 'sellers',
        'customers', 'users', 'persons', 'people', 'categories', 'units', 'companies'
      ];
      
      for (const table of tables) {
        try {
          await queryRunner.query(`DELETE FROM "${table}";`);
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
    const company = await createCompany(dataSource);
    console.log(`✅ Company created: ${company.razonSocial}\n`);

    // 2. Create Admin User
    logWithTime('Creating Admin User...');
    const admins = await createAdminUsers(dataSource, company);
    console.log(`✅ Admin user created: admin/098098\n`);

    // 3. Create Units
    logWithTime('Creating Units (5x)...');
    const units = await createUnits(dataSource);
    console.log(`✅ Units created: ${units.length}\n`);

    // 4. Create Categories
    logWithTime('Creating Categories (4x)...');
    const categories = await createCategories(dataSource);
    console.log(`✅ Categories created: ${categories.length}\n`);

    // 5. Create Products
    logWithTime('Creating Products (20x)...');
    const products = await createProducts(dataSource, categories, units);
    console.log(`✅ Products created: ${products.length}\n`);

    // 6. Create Sellers
    logWithTime('Creating Sellers with Users (10x)...');
    const sellers = await createSellers(dataSource, company);
    console.log(`✅ Sellers created: ${sellers.length}\n`);

    // 7. Create Customers
    logWithTime('Creating Customers (50x)...');
    const customers = await createCustomers(dataSource, company, sellers);
    console.log(`✅ Customers created: ${customers.length}\n`);

    // 8. Create Chart of Accounts
    logWithTime('Creating Chart of Accounts...');
    const accountsCount = await createChartOfAccounts(dataSource);
    console.log(`✅ Chart of Accounts created: ${accountsCount} accounts\n`);

    // 9. Create Bank Accounts (both as JSON array in Company and as separate entities)
    logWithTime('Creating Bank Accounts...');
    const bankAccountsData = await createCompanyBankAccounts();
    
    // Add as JSON array to Company
    company.bankAccounts = bankAccountsData;
    await dataSource.getRepository(Company).save(company);
    
    // Additionally create CompanyAccount entities for full CRUD support
    const companyAccountEntities = await createCompanyAccountEntities(dataSource, company);
    console.log(`✅ Bank accounts created: ${bankAccountsData.length} (JSON) + ${companyAccountEntities.length} (entities)\n`);

    return {
      company,
      admins,
      sellers,
      customers,
      products,
      units,
      categories,
      accountsCount,
      bankAccounts: bankAccountsData,
    };
  } catch (error) {
    console.error('❌ Error during Phase 1 seeding:', error);
    throw error;
  }
}

async function createCompany(dataSource: DataSource): Promise<Company> {
  const repo = dataSource.getRepository(Company);
  const company = repo.create({
    id: generateUUID(),
    razonSocial: 'Arrocería Central S.A.',
    rut: '76.019.456-8',
    giro: 'Venta al por mayor de alimentos',
    direccionLegal: 'Avenida Concordia 8500, Puente Alto, RM',
    telefono: '+56227654321',
    emailCorporativo: 'info@arroceria-central.cl',
    bankAccounts: [],
  });
  return repo.save(company);
}

async function createAdminUsers(dataSource: DataSource, company: Company): Promise<User[]> {
  // Create only admin/098098
  const adminPerson = dataSource.getRepository(Person).create({
    id: generateUUID(),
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
    id: generateUUID(),
    userName: 'admin',
    mail: adminPerson.email!,
    pass: '098098',
    rol: UserRole.ADMIN,
    person: adminPerson,
  });
  const savedAdmin = await dataSource.getRepository(User).save(adminUser);

  return [savedAdmin];
}

async function createSellers(dataSource: DataSource, company: Company): Promise<Seller[]> {
  const sellerNames = generateSellerNames();
  const sellers: Seller[] = [];

  for (let i = 0; i < sellerNames.length; i++) {
    const [firstName, lastName] = sellerNames[i].split(' ');

    const person = dataSource.getRepository(Person).create({
      id: generateUUID(),
      type: PersonType.NATURAL,
      firstName,
      lastName,
      documentType: DocumentType.RUT,
      documentNumber: generateRUT(100 + i),
      email: generateEmail(sellerNames[i]),
      phone: generatePhoneNumber(),
      address: generateAddress(),
    });
    await dataSource.getRepository(Person).save(person);

    const user = dataSource.getRepository(User).create({
      id: generateUUID(),
      userName: `seller${i + 1}`,
      mail: person.email!,
      pass: 'Seller@123',
      rol: UserRole.SELLER,
      person,
    });
    const savedUser = await dataSource.getRepository(User).save(user);

    const seller = dataSource.getRepository(Seller).create({
      id: generateUUID(),
      user: savedUser,
      commissionPercentage: generateCommissionPercentage(),
      commissionHistory: [
        {
          date: new Date(),
          oldCommission: null,
          newCommission: generateCommissionPercentage(),
        },
      ],
    });
    const savedSeller = await dataSource.getRepository(Seller).save(seller);
    sellers.push(savedSeller);
  }

  return sellers;
}

async function createUnits(dataSource: DataSource): Promise<Unit[]> {
  const unitDefs = [
    { name: 'Kilogramo', symbol: 'kg', dimension: UnitDimension.MASS, factor: 1, isBase: true },
    { name: 'Saco 25kg', symbol: 'sk25', dimension: UnitDimension.MASS, factor: 25, isBase: false },
    { name: 'Saco 50kg', symbol: 'sk50', dimension: UnitDimension.MASS, factor: 50, isBase: false },
    { name: 'Tonelada', symbol: 't', dimension: UnitDimension.MASS, factor: 1000, isBase: false },
    { name: 'Unidad', symbol: 'u', dimension: UnitDimension.COUNT, factor: 1, isBase: true },
  ];

  const units: Unit[] = [];
  for (const def of unitDefs) {
    const unit = dataSource.getRepository(Unit).create({
      id: generateUUID(),
      name: def.name,
      symbol: def.symbol,
      dimension: def.dimension,
      conversionFactor: def.factor,
      isBase: def.isBase,
      allowDecimals: true,
      active: true,
    });
    const saved = await dataSource.getRepository(Unit).save(unit);
    units.push(saved);
  }
  return units;
}

async function createCompanyBankAccounts(): Promise<PersonBankAccount[]> {
  const bankAccounts: PersonBankAccount[] = [
    {
      bankName: BankName.BANCO_ESTADO,
      accountType: AccountTypeName.CUENTA_CORRIENTE,
      accountNumber: '12345678901',
      accountHolderName: 'Arrocería Central S.A.',
      isPrimary: true,
      notes: 'Cuenta principal para ventas',
      currentBalance: 0,
    },
    {
      bankName: BankName.BANCO_SANTANDER,
      accountType: AccountTypeName.CUENTA_AHORRO,
      accountNumber: '22345678902',
      accountHolderName: 'Arrocería Central S.A.',
      isPrimary: false,
      notes: 'Cuenta secundaria',
      currentBalance: 0,
    },
    {
      bankName: BankName.BANCO_ITAU,
      accountType: AccountTypeName.CUENTA_CORRIENTE,
      accountNumber: '32345678903',
      accountHolderName: 'Arrocería Central S.A.',
      isPrimary: false,
      notes: 'Pagos a proveedores',
      currentBalance: 0,
    },
    {
      bankName: BankName.BANCO_CHILE,
      accountType: AccountTypeName.CUENTA_CORRIENTE,
      accountNumber: '42345678904',
      accountHolderName: 'Arrocería Central S.A.',
      isPrimary: false,
      notes: 'Cuenta en dólares',
      currentBalance: 0,
    },
    {
      bankName: BankName.BANCO_SCOTIABANK,
      accountType: AccountTypeName.CUENTA_AHORRO,
      accountNumber: '52345678905',
      accountHolderName: 'Arrocería Central S.A.',
      isPrimary: false,
      notes: 'Fondo de contingencia',
      currentBalance: 0,
    },
  ];

  return bankAccounts;
}

async function createCompanyAccountEntities(
  dataSource: DataSource,
  company: Company
): Promise<CompanyAccount[]> {
  const repo = dataSource.getRepository(CompanyAccount);
  const entities: CompanyAccount[] = [];

  const accountDefs = [
    {
      bankName: 'Banco del Estado de Chile',
      accountNumber: '12345678901',
      accountHolder: 'Arrocería Central S.A.',
      accountType: 'Cuenta Corriente',
      currency: 'CLP',
      notes: 'Cuenta principal para ventas',
    },
    {
      bankName: 'Banco Santander Chile',
      accountNumber: '22345678902',
      accountHolder: 'Arrocería Central S.A.',
      accountType: 'Cuenta de Ahorro',
      currency: 'CLP',
      notes: 'Cuenta secundaria',
    },
    {
      bankName: 'Banco Itaú Corpbanca',
      accountNumber: '32345678903',
      accountHolder: 'Arrocería Central S.A.',
      accountType: 'Cuenta Corriente',
      currency: 'CLP',
      notes: 'Pagos a proveedores',
    },
    {
      bankName: 'Banco de Chile',
      accountNumber: '42345678904',
      accountHolder: 'Arrocería Central S.A.',
      accountType: 'Cuenta Corriente',
      currency: 'USD',
      notes: 'Cuenta en dólares',
    },
    {
      bankName: 'Scotiabank Chile',
      accountNumber: '52345678905',
      accountHolder: 'Arrocería Central S.A.',
      accountType: 'Cuenta de Ahorro',
      currency: 'CLP',
      notes: 'Fondo de contingencia',
    },
  ];

  for (const def of accountDefs) {
    const account = repo.create({
      id: generateUUID(),
      companyId: company.id,
      bankName: def.bankName,
      accountNumber: def.accountNumber,
      accountHolder: def.accountHolder,
      accountType: def.accountType as any,
      currency: def.currency as any,
      isActive: true,
      notes: def.notes,
    });
    const saved = await repo.save(account);
    entities.push(saved);
  }

  return entities;
}

async function createCategories(dataSource: DataSource): Promise<Category[]> {
  const categoryNames = [
    'Arroz Blanco',
    'Arroz Integral',
    'Arroz Especializado',
    'Subproductos',
  ];

  const categories: Category[] = [];
  for (const name of categoryNames) {
    const cat = dataSource.getRepository(Category).create({
      id: generateUUID(),
      name,
      description: `Categoría de productos: ${name}`,
      isActive: true,
    });
    const saved = await dataSource.getRepository(Category).save(cat);
    categories.push(saved);
  }
  return categories;
}

async function createProducts(
  dataSource: DataSource,
  categories: Category[],
  units: Unit[],
): Promise<Product[]> {
  const unitMass = units[0]; // kg

  const productDefs = [
    { name: 'Arroz Blanco Premium', catIdx: 0, price: 1200 },
    { name: 'Arroz Blanco Extra', catIdx: 0, price: 1400 },
    { name: 'Arroz Blanco Standard', catIdx: 0, price: 900 },
    { name: 'Arroz Integral Orgánico', catIdx: 1, price: 2000 },
    { name: 'Arroz Integral Premium', catIdx: 1, price: 1800 },
    { name: 'Arroz Integral Standard', catIdx: 1, price: 1500 },
    { name: 'Arroz Arborio', catIdx: 2, price: 2500 },
    { name: 'Arroz Carnaroli', catIdx: 2, price: 2400 },
    { name: 'Arroz Bomba', catIdx: 2, price: 3000 },
    { name: 'Arroz Jasmine', catIdx: 2, price: 3500 },
    { name: 'Salvado de Arroz', catIdx: 3, price: 300 },
    { name: 'Harina de Arroz', catIdx: 3, price: 800 },
    { name: 'Polvillo', catIdx: 3, price: 200 },
    { name: 'Arroz Roto', catIdx: 3, price: 500 },
    { name: 'Arroz Parbolizado', catIdx: 0, price: 1100 },
    { name: 'Arroz Largo Fino', catIdx: 0, price: 1300 },
    { name: 'Arroz Corto', catIdx: 0, price: 850 },
    { name: 'Mix Granos', catIdx: 2, price: 2200 },
    { name: 'Arroz Basmati', catIdx: 2, price: 4000 },
    { name: 'Arroz Rojo', catIdx: 1, price: 2200 },
  ];

  const products: Product[] = [];
  for (let i = 0; i < productDefs.length; i++) {
    const def = productDefs[i];
    const price = generateProductPrice(def.price);

    const prod = dataSource.getRepository(Product).create({
      id: generateUUID(),
      name: def.name,
      description: `Producto: ${def.name}`,
      sku: `ARR-${String(i + 1).padStart(6, '0')}`,
      category: categories[def.catIdx],
      unit: unitMass,
      price,
      barcode: `8801234567${String(i).padStart(3, '0')}`,
      active: true,
    });
    const saved = await dataSource.getRepository(Product).save(prod);
    products.push(saved);
  }
  return products;
}

async function createCustomers(
  dataSource: DataSource,
  company: Company,
  sellers: Seller[],
): Promise<Customer[]> {
  const customerNames = generateCustomerNames();
  const businessNames = generateBusinessNames();
  const customers: Customer[] = [];

  for (let i = 0; i < 50; i++) {
    const names = customerNames[i].split(' ');
    const firstName = names[0];
    const lastName = names.slice(1).join(' ');

    const person = dataSource.getRepository(Person).create({
      id: generateUUID(),
      type: PersonType.COMPANY,
      businessName: businessNames[i],
      firstName,
      lastName,
      documentType: DocumentType.RUT,
      documentNumber: generateRUT(1000 + i),
      email: generateEmail(customerNames[i]),
      phone: generatePhoneNumber(),
      address: generateAddress(),
    });
    await dataSource.getRepository(Person).save(person);

    const assignedSeller = sellers[Math.floor(Math.random() * sellers.length)];
    const sellerUser = assignedSeller.user;

    const customer = dataSource.getRepository(Customer).create({
      id: person.id,
      person,
      creditLimit: generateCreditLimit(),
      currentBalance: 0,
      paymentTermsDays: generatePaymentTerms(),
      assignedSeller: sellerUser,
    });
    const saved = await dataSource.getRepository(Customer).save(customer);
    customers.push(saved);
  }

  return customers;
}

async function createChartOfAccounts(dataSource: DataSource): Promise<number> {
  // Chart of Accounts based on AYG Business Requirements
  // 6 MVP Accounts + 2 V1.0 Planned Accounts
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
      code: '1.1.02',
      name: 'Caja - Vendedores',
      type: 'ASSET',
      normalBalance: 'DEBIT',
      description: 'Efectivo en poder de vendedores en terreno',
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

    // MVP - Revenue
    {
      code: '4.1.01',
      name: 'Ventas',
      type: 'REVENUE',
      normalBalance: 'CREDIT',
      description: 'Ingresos por ventas (neto de IVA)',
    },

    // V1.0 - Expenses
    {
      code: '4.2.01',
      name: 'Gasto Incobrables',
      type: 'EXPENSE',
      normalBalance: 'DEBIT',
      description: 'Pérdida por deuda incobrable (write-off de clientes morosos)',
    },
  ];

  let created = 0;
  for (const def of accountDefs) {
    const account = dataSource.getRepository(Account).create({
      id: generateUUID(),
      code: def.code,
      name: def.name,
      type: def.type as 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE',
      normalBalance: def.normalBalance as 'DEBIT' | 'CREDIT',
      balance: 0,
    });
    await dataSource.getRepository(Account).save(account);
    created++;
  }

  return created;
}
