/**
 * PHASE 1 - Base Data Seed (CORRECTED VERSION)
 * 
 * Creates foundational data with REAL entity property names
 */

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
    // 1. Create Company
    logWithTime('Creating Company...');
    const company = await createCompany(dataSource);
    console.log(`✅ Company created: ${company.razonSocial}\n`);

    // 2. Create Admin Users
    logWithTime('Creating Admin Users (3x)...');
    const admins = await createAdminUsers(dataSource, company);
    console.log(`✅ Admin users created: ${admins.length}\n`);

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
  const adminNames = ['Felipe García', 'Claudia Pérez', 'Roberto Martínez'];
  const admins: User[] = [];

  for (let i = 0; i < adminNames.length; i++) {
    const [firstName, lastName] = adminNames[i].split(' ');

    const person = dataSource.getRepository(Person).create({
      id: generateUUID(),
      type: PersonType.NATURAL,
      firstName,
      lastName,
      documentType: DocumentType.RUT,
      documentNumber: generateRUT(i),
      email: generateEmail(adminNames[i], 'admin.arroceria-central.cl'),
      phone: generatePhoneNumber(),
      address: generateAddress(),
    });
    await dataSource.getRepository(Person).save(person);

    const user = dataSource.getRepository(User).create({
      id: generateUUID(),
      userName: `admin${i + 1}`,
      mail: person.email!,
      pass: 'Admin@123',
      rol: UserRole.ADMIN,
      person,
    });
    const savedUser = await dataSource.getRepository(User).save(user);
    admins.push(savedUser);
  }

  return admins;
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
  const accountDefs = [
    // Assets
    { code: '1000', name: 'Caja y Bancos', type: 'ASSET' },
    { code: '1100', name: 'Cuentas por Cobrar', type: 'ASSET' },
    { code: '1200', name: 'Inventarios', type: 'ASSET' },
    { code: '1300', name: 'Activos Fijos', type: 'ASSET' },

    // Liabilities
    { code: '2000', name: 'Cuentas por Pagar', type: 'LIABILITY' },
    { code: '2100', name: 'IVA por Pagar', type: 'LIABILITY' },
    { code: '2200', name: 'Retenciones', type: 'LIABILITY' },

    // Equity
    { code: '3000', name: 'Capital', type: 'EQUITY' },
    { code: '3100', name: 'Resultados Acumulados', type: 'EQUITY' },

    // Revenue
    { code: '4000', name: 'Ventas Netas', type: 'REVENUE' },
    { code: '4100', name: 'Venta Arroz Blanco', type: 'REVENUE' },
    { code: '4110', name: 'Venta Arroz Integral', type: 'REVENUE' },
    { code: '4120', name: 'Venta Productos Especiales', type: 'REVENUE' },

    // Expenses
    { code: '5000', name: 'Costo de Ventas', type: 'EXPENSE' },
    { code: '5100', name: 'Sueldos', type: 'EXPENSE' },
    { code: '5110', name: 'Comisiones', type: 'EXPENSE' },
    { code: '5200', name: 'Arriendo', type: 'EXPENSE' },
    { code: '5210', name: 'Servicios', type: 'EXPENSE' },
    { code: '5220', name: 'Transporte', type: 'EXPENSE' },
  ];

  let created = 0;
  for (const def of accountDefs) {
    const account = dataSource.getRepository(Account).create({
      id: generateUUID(),
      code: def.code,
      name: def.name,
      type: def.type as 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE',
      normalBalance: 'DEBIT',
      balance: 0,
    });
    await dataSource.getRepository(Account).save(account);
    created++;
  }

  return created;
}
