/**
 * PHASE 1 - Base Data Seed (CORRECTED VERSION)
 * 
 * Creates foundational data with REAL entity property names
 */

import { COMMISSION_TABLES, seedCommissionData } from './commissions.seed';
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
import { Transaction } from '../modules/transaction/domain/transaction.entity';
import { DebtCommitment } from '../modules/transaction/domain/debt-commitment.entity';
import { Ledger } from '../modules/transaction/domain/ledger.entity';
import { hashPassword } from '../shared/utils/password.util';
import { TransactionType, TransactionStatus } from '../shared/enums/transaction.enums';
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
  demoSaleDate,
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
        ...COMMISSION_TABLES,
        'transactions', 'accounts', 'products', 'sellers',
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

    logWithTime('Creating commission plan and goals...');
    const commissionData = await seedCommissionData(dataSource, sellers);
    console.log(`✅ Commission plans: ${commissionData.plans}, goals: ${commissionData.goals}\n`);

    // 7. Create Customers
    logWithTime('Creating Customers (50x)...');
    const customers = await createCustomers(dataSource, company, sellers);
    console.log(`✅ Customers created: ${customers.length}\n`);

    // 8. Create Chart of Accounts (MUST be BEFORE Confirmed Sales to have accounts ready)
    logWithTime('Creating Chart of Accounts...');
    const accountsCount = await createChartOfAccounts(dataSource);
    console.log(`✅ Chart of Accounts created: ${accountsCount} accounts\n`);

    // 8.5 Create Sales Notes (30 total: 20 current month, 10 previous month)
    logWithTime('Creating Sales Notes...');
    const salesNotes = await createSalesNotes(dataSource, customers, sellers, products);
    console.log(`✅ Sales notes created: ${salesNotes.length} (20 current month, 10 previous month)\n`);

    // 8.75 Create Confirmed Sales with DebtCommitments (20 total: 10 current month, 10 previous month)
    logWithTime('Creating Confirmed Sales with DebtCommitments & Ledger Entries...');
    const confirmedSales = await createConfirmedSales(dataSource, customers, sellers, products);
    console.log(`✅ Confirmed sales created: ${confirmedSales.length} (10 current month, 10 previous month)\n`);

    // 9. Create Bank Accounts (both as JSON array in Company and as separate entities)
    logWithTime('Creating Bank Accounts...');
    const bankAccountsData = await createCompanyBankAccounts();
    
    // Add as JSON array to Company
    company.bankAccounts = bankAccountsData;
    await dataSource.getRepository(Company).save(company);
    
    // Additionally create CompanyAccount entities for full CRUD support
    const companyAccountEntities = await createCompanyAccountEntities(dataSource, company);
    console.log(`✅ Bank accounts created: ${bankAccountsData.length} (JSON) + ${companyAccountEntities.length} (entities)\n`);

    // 10. Synchronize Account Balances from Ledger Entries
    logWithTime('Synchronizing account balances from Ledger...');
    await syncAccountBalancesFromLedger(dataSource);
    console.log(`✅ Account balances synchronized\n`);

    return {
      company,
      admins,
      sellers,
      customers,
      products,
      units,
      categories,
      salesNotes,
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

async function createAdminUsers(dataSource: DataSource, company: Company): Promise<User[]> {
  // Create only admin/098098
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
    // Let TypeORM generate the UUID, don't assign one manually
    userName: 'admin',
    mail: adminPerson.email!,
    pass: await hashPassword('098098'),
    rol: UserRole.ADMIN,
    person: adminPerson,
  });
  const savedAdmin = await dataSource.getRepository(User).save(adminUser);

  return [savedAdmin];
}

async function createSellers(dataSource: DataSource, company: Company): Promise<Seller[]> {
  const sellerNames = generateSellerNames();
  const sellers: Seller[] = [];
  // Un solo hash para todos los vendedores de prueba (bcrypt es lento a propósito)
  const sellerPasswordHash = await hashPassword('Seller@123');
  
  // Predefined commission values for each seller (realistic range: 5-15%)
  const commissionValues = [8.5, 10.0, 7.5, 12.0, 6.5, 9.5, 11.0, 7.0, 13.5, 8.0];

  for (let i = 0; i < sellerNames.length; i++) {
    const [firstName, lastName] = sellerNames[i].split(' ');
    const sellerCommission = commissionValues[i] || generateCommissionPercentage();

    const person = dataSource.getRepository(Person).create({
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
      userName: `seller${i + 1}`,
      mail: person.email!,
      pass: sellerPasswordHash,
      rol: UserRole.SELLER,
      person,
    });
    const savedUser = await dataSource.getRepository(User).save(user);

    const seller = dataSource.getRepository(Seller).create({
      user: savedUser,
      commissionPercentage: sellerCommission,
    });
    const savedSeller = await dataSource.getRepository(Seller).save(seller);
    console.log(`   📊 ${firstName} ${lastName}: ${sellerCommission}% commission`);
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

async function createCompanyBankAccounts(): Promise<PersonBankAccount[]> {
  const bankAccounts: PersonBankAccount[] = [
    {
      bankName: BankName.BANCO_ESTADO,
      accountType: AccountTypeName.CUENTA_CORRIENTE,
      accountNumber: '12345678901',
      accountHolderName: 'Aparicio y Garcia Ltda.',
      isPrimary: true,
      notes: 'Cuenta principal para ventas',
      currentBalance: 0,
    },
    {
      bankName: BankName.BANCO_SANTANDER,
      accountType: AccountTypeName.CUENTA_CORRIENTE,
      accountNumber: '22345678902',
      accountHolderName: 'Aparicio y Garcia Ltda.',
      isPrimary: false,
      notes: 'Cuenta secundaria para pagos',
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
      accountHolder: 'Aparicio y Garcia Ltda.',
      accountType: 'Cuenta Corriente',
      notes: 'Cuenta principal para ventas',
    },
    {
      bankName: 'Banco Santander Chile',
      accountNumber: '22345678902',
      accountHolder: 'Aparicio y Garcia Ltda.',
      accountType: 'Cuenta Corriente',
      notes: 'Cuenta secundaria para pagos',
    },
  ];

  for (const def of accountDefs) {
    const account = repo.create({
      companyId: company.id,
      bankName: def.bankName,
      accountNumber: def.accountNumber,
      accountHolder: def.accountHolder,
      accountType: def.accountType as any,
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

    // assignedSeller is a Seller (the vendor profile), not the User behind it
    const assignedSeller = sellers[Math.floor(Math.random() * sellers.length)];

    const customer = dataSource.getRepository(Customer).create({
      id: person.id,
      person,
      creditLimit: generateCreditLimit(),
      currentBalance: 0,
      paymentTermsDays: generatePaymentTerms(),
      assignedSeller,
    });
    const saved = await dataSource.getRepository(Customer).save(customer);
    customers.push(saved);
  }

  return customers;
}

/**
 * Create sales notes (transactions) seeded into DB.
 * - total 20: first 10 => previous month, next 10 => current month
 * - max 2 products per sale
 */
async function createSalesNotes(
  dataSource: DataSource,
  customers: Customer[],
  sellers: Seller[],
  products: Product[],
): Promise<Transaction[]> {
  const repo = dataSource.getRepository(Transaction);
  const created: Transaction[] = [];

  if (!products.length || !customers.length || !sellers.length) return created;

  const now = new Date();

  const total = 20;
  for (let i = 0; i < total; i++) {
    const isPrev = i < 10;
    // pick a seller and customer (round-robin)
    const seller = sellers[i % sellers.length];
    const customer = customers[i % customers.length];

    const itemsCount = (i % 2) + 1; // 1 or 2
    const items: Array<any> = [];
    let netAmount = 0;
    for (let j = 0; j < itemsCount; j++) {
      const prod = products[(i + j) % products.length];
      const qty = ((i + j) % 5) + 1; // 1..5
      const unitPrice = prod.price ?? 1000; // Already integer
      const totalLine = qty * unitPrice;
      netAmount += totalLine;
      items.push({ productId: prod.id, productName: prod.name, quantity: qty, unitPrice, total: totalLine });
    }

    const tax = Math.round(netAmount * 0.19);
    const amount = netAmount + tax;

    // date: day distributes across month
    const createdAt = demoSaleDate(now, isPrev, i);

    const docNumber = `NV-${String(i + 1).padStart(5, '0')}`;

    const tx = repo.create({
      documentNumber: docNumber,
      type: TransactionType.SALE_ORDER,
      status: TransactionStatus.OPEN,
      customer,
      customerId: customer.id,
      user: seller.user,
      userId: seller.user.id,
      amount,
      paymentMethod: undefined,
      metadata: { items, netAmount, taxAmount: tax, notes: `Seeded sale ${docNumber}` },
      createdAt,
    } as any);

    const saved = (await repo.save(tx) as unknown) as Transaction;
    created.push(saved);
  }

  return created;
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
  }

  return created;
}

async function createConfirmedSales(
  dataSource: DataSource,
  customers: Customer[],
  sellers: Seller[],
  products: Product[],
): Promise<Transaction[]> {
  const txRepo = dataSource.getRepository(Transaction);
  const dcRepo = dataSource.getRepository(DebtCommitment);
  const ledgerRepo = dataSource.getRepository(Ledger);
  const customerRepo = dataSource.getRepository(Customer);
  const created: Transaction[] = [];

  if (!products.length || !customers.length || !sellers.length) return created;

  const now = new Date();
  const VAT_RATE = 0.19;

  const total = 20;
  for (let i = 0; i < total; i++) {
    const isPrev = i < 10;
    const seller = sellers[i % sellers.length];
    const customer = customers[(i + 1) % customers.length];

    // 2-3 items per sale
    const itemsCount = (i % 2) + 2; // 2 or 3
    const items: Array<any> = [];
    let netAmount = 0;
    for (let j = 0; j < itemsCount; j++) {
      const prod = products[(i * 2 + j) % products.length];
      const qty = ((i + j) % 3) + 2; // 2..4 units
      const unitPrice = prod.price ?? 1000; // Already integer
      const totalLine = qty * unitPrice;
      netAmount += totalLine;
      items.push({
        productId: prod.id,
        productName: prod.name,
        quantity: qty,
        unitPrice,
        total: totalLine,
        unit: prod.unit ? { id: prod.unit.id, name: prod.unit.name, symbol: prod.unit.symbol } : undefined,
      });
    }

    const tax = Math.round(netAmount * VAT_RATE);
    const amount = netAmount + tax;

    // date: day distributes across month
    const createdAt = demoSaleDate(now, isPrev, i);

    const docNumber = `VTA-${String(i + 1).padStart(6, '0')}`;

    // Create SALE transaction
    const tx = txRepo.create({
      documentNumber: docNumber,
      type: TransactionType.SALE,
      status: TransactionStatus.PENDING,
      customer,
      customerId: customer.id,
      user: seller.user,
      userId: seller.user.id,
      amount,
      paymentMethod: undefined,
      metadata: { items, netAmount, taxAmount: tax, notes: `Seeded confirmed sale ${docNumber}` },
      createdAt,
    } as any);

    const savedTx = (await txRepo.save(tx) as unknown) as Transaction;

    // Create DebtCommitments: 2 payment terms (50% each at 30 and 60 days)
    const term1DueDate = new Date(createdAt);
    term1DueDate.setDate(term1DueDate.getDate() + 30);

    const term2DueDate = new Date(createdAt);
    term2DueDate.setDate(term2DueDate.getDate() + 60);

    const halfAmount = Math.round(amount / 2);
    const remainingAmount = amount - halfAmount;

    // DebtCommitment 1 (50% at 30 days)
    const dc1 = dcRepo.create({
      transactionId: savedTx.id,
      dueDate: term1DueDate,
      amount: halfAmount,
      status: 'PENDING',
      paymentMethod: i % 2 === 0 ? 'CHECK' : 'TRANSFER',
      referenceNumber: i % 2 === 0 ? `CHK-${String(i + 1000).padStart(6, '0')}` : undefined,
    } as any);
    await dcRepo.save(dc1);

    // DebtCommitment 2 (50% at 60 days)
    const dc2 = dcRepo.create({
      transactionId: savedTx.id,
      dueDate: term2DueDate,
      amount: remainingAmount,
      status: 'PENDING',
      paymentMethod: i % 2 === 0 ? 'TRANSFER' : 'CHECK',
      referenceNumber: i % 2 === 1 ? `CHK-${String(i + 2000).padStart(6, '0')}` : undefined,
    } as any);
    await dcRepo.save(dc2);

    // ===== GENERAR ASIENTOS CONTABLES (Doble Partida) =====
    // Venta = DEBIT Cuentas por Cobrar | CREDIT Ventas + IVA

    // 1. DÉBITO: Cuentas por Cobrar (monto total = neto + IVA)
    const ledger1 = ledgerRepo.create({
      accountCode: '1.1.01', // Cuentas por Cobrar
      debit: amount, // Total: neto + IVA
      credit: 0,
      transactionId: savedTx.id,
      customerId: customer.id,
      description: `Cta. Cte. Venta ${docNumber}`,
      createdAt,
    });
    await ledgerRepo.save(ledger1);

    // 2. CRÉDITO: Ventas (Ingreso Neto)
    const ledger2 = ledgerRepo.create({
      accountCode: '4.1.01', // Ventas
      debit: 0,
      credit: netAmount,
      transactionId: savedTx.id,
      customerId: customer.id,
      description: `Venta ${docNumber}`,
      createdAt,
    });
    await ledgerRepo.save(ledger2);

    // 3. CRÉDITO: IVA Débito Fiscal
    const ledger3 = ledgerRepo.create({
      accountCode: '2.1.01', // IVA Débito Fiscal
      debit: 0,
      credit: tax,
      transactionId: savedTx.id,
      description: `IVA Venta ${docNumber}`,
      createdAt,
    });
    await ledgerRepo.save(ledger3);

    // Actualizar balance del cliente
    customer.currentBalance += amount;
    await customerRepo.save(customer);

    created.push(savedTx);
  }

  return created;
}

/**
 * Synchronize account balances from Ledger entries
 * Calculates the balance for each account based on its Ledger entries
 */
async function syncAccountBalancesFromLedger(dataSource: DataSource): Promise<void> {
  const queryRunner = dataSource.createQueryRunner();
  
  try {
    // Get ledger summary grouped by account code
    const ledgerSummary = await queryRunner.query(`
      SELECT "accountCode", 
             COALESCE(SUM(debit), 0) as total_debits,
             COALESCE(SUM(credit), 0) as total_credits,
             COALESCE(SUM(debit - credit), 0) as balance
      FROM ledger
      GROUP BY "accountCode"
    `);

    // Update each account's balance
    for (const row of ledgerSummary) {
      await queryRunner.query(
        `UPDATE accounts SET balance = $1 WHERE code = $2`,
        [row.balance, row.accountCode]
      );
    }
  } finally {
    await queryRunner.release();
  }
}
