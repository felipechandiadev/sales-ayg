import "reflect-metadata";
import * as dotenv from "dotenv";
import { DataSource } from "typeorm";
import { v4 as uuidv4 } from "uuid";
import { User, UserRole } from "./modules/user/domain/user.entity";
import { Seller, CommissionType } from "./modules/seller/domain/seller.entity";
import { Person } from "./modules/person/domain/person.entity";
import { Company } from "./modules/company/domain/company.entity";
import { Unit, UnitDimension } from "./modules/unit/domain/unit.entity";
import { Customer } from "./modules/customer/domain/customer.entity";
import { Product } from "./modules/product/domain/product.entity";
import { Category } from "./modules/category/domain/category.entity";
import { Transaction } from "./modules/transaction/domain/transaction.entity";
import { DebtCommitment } from "./modules/transaction/domain/debt-commitment.entity";
import { Ledger } from "./modules/transaction/domain/ledger.entity";
import { QuotationTransformation } from "./modules/transaction/domain/quotation-transformation.entity";
import { Account } from "./modules/accounting/domain/account.entity";
import {
  TransactionType,
  TransactionStatus,
  DebtStatus,
  PaymentMethod,
} from "./shared/enums/transaction.enums";
import { AccountCodes, VAT_RATE } from "./shared/constants/account-codes";

// Load environment variables
dotenv.config();

/**
 * Database Seed Script
 * Creates initial data for the application
 */
async function seed() {
  console.log("🌱 Starting database seed...");

  // Create database connection
  const dataSource = new DataSource({
    type: "postgres",
    host: process.env.DATABASE_HOST || "localhost",
    port: parseInt(process.env.DATABASE_PORT || "5432"),
    username: process.env.DATABASE_USER || "postgres",
    password: process.env.DATABASE_PASSWORD || "postgres",
    database: process.env.DATABASE_NAME || "sales-ayg",
    entities: [
      Person,
      User,
      Seller,
      Company,
      Unit,
      Customer,
      Product,
      Category,
      Transaction,
      DebtCommitment,
      Ledger,
      QuotationTransformation,
      Account,
    ],
    synchronize: true,
    dropSchema: true, // Drop schema before synchronizing to ensure integer types
  });

  try {
    // Initialize connection
    await dataSource.initialize();
    console.log("✅ Database connection established");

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
    console.log("🧹  Clearing existing data...");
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
      console.log("🧹  Tables emptied");
    } catch (error) {
      console.log("ℹ️  Some tables may be empty already, continuing...");
    }

    // Create admin user
    let adminUser = await userRepository.findOne({
      where: { userName: "admin" },
      relations: ["person"],
    });

    if (adminUser) {
      // Enforce known dev credential
      if (adminUser.pass !== "098098") {
        adminUser.pass = "098098";
        await userRepository.save(adminUser);
        console.log("✅ Admin password normalized to 098098");
      } else {
        console.log("⚠️  Admin user already exists with correct password");
      }
    } else {
      // create person record for admin
      const adminPerson = personRepository.create({
        id: uuidv4(),
        firstName: "Administrador",
        lastName: "de Sistema",
        documentType: null,
        documentNumber: "11.111.111-1",
      });
      await personRepository.save(adminPerson);

      // Create admin user linked to person
      adminUser = userRepository.create({
        id: uuidv4(),
        userName: "admin",
        pass: "098098", // Plain text password (no hashing as per current auth.service.ts)
        mail: "admin@ayg.cl",
        rol: UserRole.ADMIN,
        person: adminPerson,
      });

      await userRepository.save(adminUser);
      console.log("✅ Admin user created successfully");
      console.log("   Username: admin");
      console.log("   Password: 098098");
      console.log("   Email: admin@ayg.cl");
      console.log("   Role: ADMIN");
      console.log("   Linked person DNI: 11.111.111-1");
    }

    // Create seller users
    const existingSellers = await userRepository.find({
      where: { rol: UserRole.SELLER },
    });

    const sellersData = [
      {
        firstName: "Carlos",
        lastName: "Muñoz González",
        documentNumber: "18.456.789-3",
        userName: "seller",
        email: "seller@ayg.cl",
      },
      {
        firstName: "Patricia",
        lastName: "Silva Rodríguez",
        documentNumber: "16.234.567-K",
        userName: "seller1",
        email: "patriciasilva@ayg.cl",
      },
      {
        firstName: "Diego",
        lastName: "Martínez López",
        documentNumber: "19.876.543-2",
        userName: "seller2",
        email: "diego.martinez@ayg.cl",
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
          pass: "098098", // Plain text password (no hashing as per current auth.service.ts)
          mail: sellerData.email,
          rol: UserRole.SELLER,
          person: sellerPerson,
        });

        await userRepository.save(sellerUser);
      }
      console.log(`✅ Created ${sellersData.length} seller users successfully`);
      for (let i = 0; i < sellersData.length; i++) {
        console.log(
          `   Seller ${i + 1}: ${sellersData[i].userName} (${sellersData[i].firstName} ${sellersData[i].lastName})`,
        );
      }
    } else {
      console.log(
        `⚠️  Seller users already exist (${existingSellers.length} sellers), skipping creation`,
      );
    }

    // Create sellers with commission data
    const allSellers = await sellerRepository.find();
    if (allSellers.length === 0) {
      // Get all users with SELLER role
      const sellerUsers = await userRepository.find({
        where: { rol: UserRole.SELLER },
        relations: ["person"],
      });

      const commissionData = [
        { commissionPercentage: 8.5, commissionType: "SALES" }, // Carlos Muñoz
        { commissionPercentage: 10.0, commissionType: "COLLECTION" }, // Patricia Silva
        { commissionPercentage: 7.5, commissionType: "SALES" }, // Diego Martínez
      ];

      for (let i = 0; i < sellerUsers.length; i++) {
        const commissionInfo = commissionData[i] || {
          commissionPercentage: 5.0,
        };
        const seller = sellerRepository.create({
          id: uuidv4(),
          user: sellerUsers[i],
          commissionType:
            CommissionType[
              commissionInfo.commissionType as keyof typeof CommissionType
            ] || CommissionType.SALES,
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
        console.log(
          `   ✅ ${sellerUsers[i].person?.firstName} ${sellerUsers[i].person?.lastName} - Commission: ${commissionInfo.commissionPercentage}%`,
        );
      }
      console.log(
        `✅ Created ${sellerUsers.length} seller commission profiles`,
      );
    } else {
      console.log(
        `⚠️  Sellers commission profiles already exist (${allSellers.length} sellers), skipping creation`,
      );
    }

    // Create base units if they don't exist
    const existingUnits = await unitRepository.find();
    if (existingUnits.length === 0) {
      const units = [
        // Mass units
        {
          id: uuidv4(),
          name: "Kilogramo",
          symbol: "kg",
          dimension: UnitDimension.MASS,
          conversionFactor: 1,
          allowDecimals: true,
          isBase: true,
          active: true,
        },
        {
          id: uuidv4(),
          name: "Gramo",
          symbol: "g",
          dimension: UnitDimension.MASS,
          conversionFactor: 0.001,
          allowDecimals: true,
          isBase: false,
          active: true,
        },
        {
          id: uuidv4(),
          name: "Tonelada",
          symbol: "t",
          dimension: UnitDimension.MASS,
          conversionFactor: 1000,
          allowDecimals: false,
          isBase: false,
          active: true,
        },
        // Volume units
        {
          id: uuidv4(),
          name: "Litro",
          symbol: "l",
          dimension: UnitDimension.VOLUME,
          conversionFactor: 1,
          allowDecimals: true,
          isBase: true,
          active: true,
        },
        {
          id: uuidv4(),
          name: "Mililitro",
          symbol: "ml",
          dimension: UnitDimension.VOLUME,
          conversionFactor: 0.001,
          allowDecimals: true,
          isBase: false,
          active: true,
        },
        // Count units
        {
          id: uuidv4(),
          name: "Unidad",
          symbol: "un",
          dimension: UnitDimension.COUNT,
          conversionFactor: 1,
          allowDecimals: false,
          isBase: true,
          active: true,
        },
        {
          id: uuidv4(),
          name: "Docena",
          symbol: "doc",
          dimension: UnitDimension.COUNT,
          conversionFactor: 12,
          allowDecimals: false,
          isBase: false,
          active: true,
        },
        {
          id: uuidv4(),
          name: "Saco",
          symbol: "saco",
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
      console.log(
        `⚠️  Units already exist (${existingUnits.length} units), skipping creation`,
      );
    }

    // create two industry-related categories if missing
    const existingCats = await categoryRepository.find();
    if (existingCats.length === 0) {
      const riceCat = categoryRepository.create({
        name: "Arroces",
        isActive: true,
      });
      const polishedCat = categoryRepository.create({
        name: "Arroz Pulido",
        isActive: true,
      });
      await categoryRepository.save(riceCat);
      await categoryRepository.save(polishedCat);
      console.log("✅ Created 2 seed categories for rice business");
    }

    // -----------------------------------------------------------------
    // Seed some customers (each customer is paired with a Person)
    const existingCustomers = await customerRepository.find();
    if (existingCustomers.length === 0) {
      const customersData = [
        {
          firstName: "Roberto",
          lastName: "González",
          documentNumber: "12.345.678-9",
          creditLimit: 500000,
          currentBalance: 0,
          paymentTermsDays: 30,
        },
        {
          firstName: "María",
          lastName: "Pérez",
          documentNumber: "98.765.432-1",
          creditLimit: 250000,
          currentBalance: 0,
          paymentTermsDays: 15,
        },
        {
          firstName: "Jorge",
          lastName: "Flores",
          documentNumber: "11.222.333-4",
          creditLimit: 750000,
          currentBalance: 0,
          paymentTermsDays: 45,
        },
        {
          firstName: "Ana",
          lastName: "López",
          documentNumber: "22.333.444-5",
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
      console.log("✅ Seeded 4 customers with corresponding persons");
    }

    // -----------------------------------------------------------------
    // Seed some products (if none exist) so we can create sale transactions
    const existingProducts = await productRepository.find();
    if (existingProducts.length === 0) {
      const baseUnits = await unitRepository.find();
      const defaultUnit = baseUnits[0];
      const sampleProducts = [
        { name: "Arroz Grado 1 - Selección", price: 1200 },
        { name: "Arroz Grado 2 - Industrial", price: 900 },
        { name: "Harina Trigo 25kg", price: 25000 },
        { name: "Aceite Comestible 5l", price: 7800 },
      ];

      for (const p of sampleProducts) {
        const prod = productRepository.create({
          id: uuidv4(),
          name: p.name,
          price: p.price,
          unit: defaultUnit,
          unitId: defaultUnit.id,
          active: true,
        });
        await productRepository.save(prod);
      }
      console.log(`✅ Created ${sampleProducts.length} sample products`);
    }

    // -----------------------------------------------------------------
    // Create 20 sale transactions (notas de venta SALE_ORDER): 10 previous month, 10 current month
    const transactionRepository = dataSource.getRepository(Transaction);
    const debtCommitmentRepository = dataSource.getRepository(DebtCommitment);
    const products = await productRepository.find({ relations: ["unit"] });
    const customers = await customerRepository.find({ relations: ["person"] });
    const sellerUsers = await userRepository.find({
      where: { rol: UserRole.SELLER },
      relations: ["person"],
    });

    if (
      products.length === 0 ||
      customers.length === 0 ||
      sellerUsers.length === 0
    ) {
      console.log(
        "⚠️  Skipping transactions seed: missing products/customers/sellers",
      );
    } else {
      const totalToCreate = 20;
      const now = new Date();
      const prevMonth = new Date(now.getFullYear(), now.getMonth() - 1, 15);

      // ===== CREATE SALE_ORDER (Notas de Venta - Borradores) =====
      for (let i = 0; i < totalToCreate; i++) {
        const isPrevious = i < 10; // first 10 -> previous month, next 10 -> current month
        const createdAt = new Date(isPrevious ? prevMonth : now);
        // distribute sellers and customers
        const seller = sellerUsers[i % sellerUsers.length];
        const customer = customers[i % customers.length];

        // up to two products
        const itemsCount = (i % 2) + 1; // 1 or 2
        const items: Array<any> = [];
        let netAmount = 0;
        for (let j = 0; j < itemsCount; j++) {
          const prod = products[(i + j) % products.length];
          const quantity = ((i + j) % 5) + 1; // 1..5
          const unitPrice = prod.price ?? Math.floor(1000 + (i + j) * 100);
          const total = quantity * unitPrice; // Already integer
          netAmount += total;
          items.push({
            productId: prod.id,
            productName: prod.name,
            quantity,
            unitPrice,
            total,
            unit: prod.unit
              ? {
                  id: prod.unit.id,
                  name: prod.unit.name,
                  symbol: prod.unit.symbol,
                }
              : undefined,
          });
        }

        const taxAmount = Math.round(netAmount * 0.19); // Integer tax
        const totalAmount = netAmount + taxAmount; // Integer total

        const docNumber = `NV-${String(i + 1).padStart(5, "0")}`;

        const tx = transactionRepository.create({
          documentNumber: docNumber,
          type: TransactionType.SALE_ORDER,
          status: TransactionStatus.OPEN,
          customer,
          customerId: customer.id,
          user: seller,
          userId: seller.id,
          amount: totalAmount,
          paymentMethod: undefined,
          metadata: {
            items,
            netAmount,
            taxAmount,
            notes: `Seeded sale ${docNumber}`,
          },
          createdAt,
        } as any);

        await transactionRepository.save(tx);
      }

      console.log(
        `✅ Created ${totalToCreate} seeded SALE_ORDER transactions (notas de venta borradores)`,
      );

      // ===== INITIALIZE CHART OF ACCOUNTS (Plan de Cuentas) =====
      const accountRepository = dataSource.getRepository(Account);
      const existingAccounts = await accountRepository.find();

      if (existingAccounts.length === 0) {
        const chartOfAccounts = [
          {
            code: "1.1.01",
            name: "Cuentas por Cobrar",
            type: "ASSET" as const,
            normalBalance: "DEBIT" as const,
          },
          {
            code: "1.1.02",
            name: "Caja Vendedores",
            type: "ASSET" as const,
            normalBalance: "DEBIT" as const,
          },
          {
            code: "1.1.03",
            name: "Banco",
            type: "ASSET" as const,
            normalBalance: "DEBIT" as const,
          },
          {
            code: "1.1.04",
            name: "Cheques por Cobrar",
            type: "ASSET" as const,
            normalBalance: "DEBIT" as const,
          },
          {
            code: "2.1.01",
            name: "IVA Débito Fiscal",
            type: "LIABILITY" as const,
            normalBalance: "CREDIT" as const,
          },
          {
            code: "4.1.01",
            name: "Ventas",
            type: "REVENUE" as const,
            normalBalance: "CREDIT" as const,
          },
        ];

        for (const accData of chartOfAccounts) {
          const account = accountRepository.create({
            code: accData.code,
            name: accData.name,
            type: accData.type,
            normalBalance: accData.normalBalance,
            balance: 0,
          });
          await accountRepository.save(account);
        }
        console.log(
          `✅ Initialized chart of accounts with ${chartOfAccounts.length} accounts`,
        );
      }

      // ===== CREATE SALE (Ventas Confirmadas con DebtCommitments) =====
      const totalSalesCreate = 20;
      for (let i = 0; i < totalSalesCreate; i++) {
        const isPrevious = i < 10; // first 10 -> previous month, next 10 -> current month
        const createdAt = new Date(isPrevious ? prevMonth : now);
        const seller = sellerUsers[i % sellerUsers.length];
        const customer = customers[(i + 1) % customers.length]; // offset to differentiate from SALE_ORDER

        // generate 2-3 items per sale
        const itemsCount = (i % 2) + 2; // 2 or 3 items
        const items: Array<any> = [];
        let netAmount = 0;
        for (let j = 0; j < itemsCount; j++) {
          const prod = products[(i * 2 + j) % products.length];
          const quantity = ((i + j) % 3) + 2; // 2..4 units per item
          const unitPrice = prod.price ?? Math.floor(1000 + (i + j) * 150);
          const total = quantity * unitPrice; // Already integer
          netAmount += total;
          items.push({
            productId: prod.id,
            productName: prod.name,
            quantity,
            unitPrice,
            total,
            unit: prod.unit
              ? {
                  id: prod.unit.id,
                  name: prod.unit.name,
                  symbol: prod.unit.symbol,
                }
              : undefined,
          });
        }

        const taxAmount = Math.round(netAmount * 0.19); // Integer tax (IVA 19%)
        const totalAmount = netAmount + taxAmount; // Integer total

        const docNumber = `VTA-${String(i + 1).padStart(5, "0")}`;

        // Create SALE transaction
        const saleTx = transactionRepository.create({
          documentNumber: docNumber,
          type: TransactionType.SALE,
          status: TransactionStatus.PENDING,
          customer,
          customerId: customer.id,
          user: seller,
          userId: seller.id,
          amount: totalAmount,
          paymentMethod: undefined,
          metadata: {
            items,
            netAmount,
            taxAmount,
            notes: `Seeded confirmed sale ${docNumber}`,
          },
          createdAt,
        } as any);

        const savedSale = (await transactionRepository.save(
          saleTx as any,
        )) as Transaction;

        // Create payment terms (2 términos: 50% a 30 días, 50% a 60 días)
        const term1DueDate = new Date(createdAt);
        term1DueDate.setDate(term1DueDate.getDate() + 30);

        const term2DueDate = new Date(createdAt);
        term2DueDate.setDate(term2DueDate.getDate() + 60);

        const halfAmount = Math.round(totalAmount / 2);
        const remainingAmount = totalAmount - halfAmount;

        // Create DebtCommitment 1 (50%)
        const dc1 = debtCommitmentRepository.create({
          transactionId: savedSale.id,
          dueDate: term1DueDate,
          amount: halfAmount,
          status: DebtStatus.PENDING,
          paymentMethod: (i % 2 === 0
            ? PaymentMethod.CHECK
            : PaymentMethod.TRANSFER) as PaymentMethod,
          referenceNumber:
            i % 2 === 0
              ? `CHK-${String(i + 1000).padStart(6, "0")}`
              : undefined,
        } as any);
        await debtCommitmentRepository.save(dc1);

        // Create DebtCommitment 2 (50%)
        const dc2 = debtCommitmentRepository.create({
          transactionId: savedSale.id,
          dueDate: term2DueDate,
          amount: remainingAmount,
          status: DebtStatus.PENDING,
          paymentMethod: (i % 2 === 0
            ? PaymentMethod.TRANSFER
            : PaymentMethod.CHECK) as PaymentMethod,
          referenceNumber:
            i % 2 === 1
              ? `CHK-${String(i + 2000).padStart(6, "0")}`
              : undefined,
        } as any);
        await debtCommitmentRepository.save(dc2);

        // ===== CREATE LEDGER ENTRIES (Double-Entry Accounting) =====
        const ledgerRepository = dataSource.getRepository(Ledger);
        const ledgerEntries = [];

        // 1. CRÉDITO: Ventas (4.1.01) - Neto
        ledgerEntries.push(
          ledgerRepository.create({
            accountCode: AccountCodes.SALES, // 4.1.01
            debit: 0,
            credit: netAmount,
            transactionId: savedSale.id,
            customerId: customer.id,
            description: `Venta ${docNumber}`,
          }),
        );

        // 2. CRÉDITO: IVA Débito Fiscal (2.1.01) - Tax
        ledgerEntries.push(
          ledgerRepository.create({
            accountCode: AccountCodes.VAT_PAYABLE, // 2.1.01
            debit: 0,
            credit: taxAmount,
            transactionId: savedSale.id,
            description: `IVA Venta ${docNumber}`,
          }),
        );

        // 3. DÉBITO: Cuentas por Cobrar (1.1.01) - Total
        ledgerEntries.push(
          ledgerRepository.create({
            accountCode: AccountCodes.ACCOUNTS_RECEIVABLE, // 1.1.01
            debit: totalAmount,
            credit: 0,
            transactionId: savedSale.id,
            customerId: customer.id,
            description: `Cta. Cte. ${docNumber}`,
          }),
        );

        await ledgerRepository.save(ledgerEntries);
      }

      console.log(
        `✅ Created ${totalSalesCreate} seeded SALE transactions (ventas confirmadas con DebtCommitments)`,
      );
    }

    const sellers = await sellerRepository.find({ relations: ["user"] });
    const ledgerRepository = dataSource.getRepository(Ledger);

    // ===== CREATE RECEIVED PAYMENTS (CUSTOMER_PAYMENT transactions) =====
    if (sellers.length > 0 && customers.length > 0) {
      const paymentMethods = [
        PaymentMethod.CASH,
        PaymentMethod.CHECK,
        PaymentMethod.TRANSFER,
      ];
      let totalPaymentsCreated = 0;

      // Get first 15 sales (to create payments for some of them)
      const salesToPayFor = await transactionRepository.find({
        where: { type: TransactionType.SALE },
        relations: ["customer"],
        take: 15,
      });

      for (let i = 0; i < salesToPayFor.length; i++) {
        const sale = salesToPayFor[i];
        const customer = sale.customer;
        const seller = sellers[i % sellers.length];

        // Create 1-2 payment transactions per sale
        const paymentCount = (i % 3) + 1; // 1 or 2 payments
        let remainingDebt = sale.amount;

        for (let p = 0; p < paymentCount && remainingDebt > 0; p++) {
          const paymentMethod = paymentMethods[p % paymentMethods.length];
          const paymentAmount =
            p === paymentCount - 1
              ? remainingDebt
              : Math.round(remainingDebt / 2);

          const paymentDate = new Date(sale.createdAt!);
          paymentDate.setDate(paymentDate.getDate() + (15 + p * 20)); // Stagger payments

          const paymentDocNumber = `PGO-${String(totalPaymentsCreated + 1).padStart(5, "0")}`;

          // Create CUSTOMER_PAYMENT transaction
          const paymentTx = transactionRepository.create({
            documentNumber: paymentDocNumber,
            type: TransactionType.CUSTOMER_PAYMENT,
            status: TransactionStatus.PAID,
            customer,
            customerId: customer.id,
            user: seller,
            userId: seller.id,
            amount: paymentAmount,
            paymentMethod: paymentMethod as PaymentMethod,
            metadata: {
              bank:
                paymentMethod === PaymentMethod.TRANSFER
                  ? "Banco Estado"
                  : undefined,
              checkNumber:
                paymentMethod === PaymentMethod.CHECK
                  ? `CHK-${String(totalPaymentsCreated + 5000).padStart(6, "0")}`
                  : undefined,
              relatedSaleDocument: sale.documentNumber,
              notes: `Pago de ${paymentDocNumber} para ${sale.documentNumber}`,
            },
            relatedTransactionId: sale.id,
            createdAt: paymentDate,
          } as any);

          const savedPayment = (await transactionRepository.save(
            paymentTx as any,
          )) as Transaction;

          // ===== CREATE LEDGER ENTRIES for PAYMENT =====
          const paymentLedgerEntries = [];

          // 1. DÉBITO: Banco (1.2.01) - Payment amount
          paymentLedgerEntries.push(
            ledgerRepository.create({
              accountCode: AccountCodes.BANK, // 1.2.01
              debit: paymentAmount,
              credit: 0,
              transactionId: savedPayment.id,
              customerId: customer.id,
              description: `Pago ${paymentDocNumber} - Depósito`,
            }),
          );

          // 2. CRÉDITO: Cuentas por Cobrar (1.1.01) - Payment reduces AR
          paymentLedgerEntries.push(
            ledgerRepository.create({
              accountCode: AccountCodes.ACCOUNTS_RECEIVABLE, // 1.1.01
              debit: 0,
              credit: paymentAmount,
              transactionId: savedPayment.id,
              customerId: customer.id,
              description: `Pago ${paymentDocNumber} - Reduce CxC`,
            }),
          );

          await ledgerRepository.save(paymentLedgerEntries);

          // Update DebtCommitment status to PAID if full payment
          if (paymentAmount >= remainingDebt) {
            const debtCommitmentRepository =
              dataSource.getRepository(DebtCommitment);
            await debtCommitmentRepository.update(
              { transactionId: sale.id, status: DebtStatus.PENDING },
              { status: DebtStatus.PAID },
            );
          }

          remainingDebt -= paymentAmount;
          totalPaymentsCreated++;
        }
      }

      console.log(
        `✅ Created ${totalPaymentsCreated} seeded CUSTOMER_PAYMENT transactions (pagos recibidos)`,
      );
    }

    // Create QUOTATION transactions (notas de venta sin factura)
    {
      const transactionRepo = dataSource.getRepository(Transaction);
      const debtCommitmentRepo = dataSource.getRepository(DebtCommitment);
      const ledgerRepo = dataSource.getRepository(Ledger);
      const quotationTransformationRepo = dataSource.getRepository(
        QuotationTransformation,
      );

      const existingQuotations = await transactionRepo.find({
        where: { type: "QUOTATION" as any },
      });

      if (existingQuotations.length === 0) {
        const quotations = [];
        const quotationCustomers = customers.slice(10, 20); // Use customers 10-20 for quotations

        // Create 10 quotations
        for (let i = 0; i < 10; i++) {
          const customer = quotationCustomers[i % quotationCustomers.length];
          const baseAmount = Math.round(Math.random() * 15000 + 5000);
          const netAmount = Math.round(baseAmount / (1 + VAT_RATE));
          const taxAmount = baseAmount - netAmount;

          const quotation = transactionRepo.create({
            documentNumber: `NV-${String(i + 1).padStart(6, "0")}`,
            type: TransactionType.QUOTATION,
            status: TransactionStatus.PENDING,
            customerId: customer.id,
            userId: adminUser.id,
            amount: baseAmount,
            metadata: {
              netAmount,
              taxAmount,
              items: [
                {
                  productId: products[0].id,
                  productName: products[0].name,
                  quantity: Math.floor(Math.random() * 3) + 1,
                  unitPrice: Math.round(Math.random() * 5000 + 1000),
                  total: Math.round(Math.random() * 8000 + 2000),
                },
              ],
              notes: `Presupuesto del cliente ${customer.person.firstName}`,
            },
          });

          quotations.push(quotation);
        }

        await transactionRepo.save(quotations);
        console.log(
          `✅ Created ${quotations.length} QUOTATION transactions (notas de venta)`,
        );

        // Convert 3 quotations to SALE transactions
        const quotationsToConvert = quotations.slice(0, 3);

        for (let i = 0; i < quotationsToConvert.length; i++) {
          const quotation = quotationsToConvert[i];
          const documentNumber = `VTA-${String(i + 1).padStart(6, "0")}`;
          const invoiceFolio = `FAC-2026-${String(i + 1).padStart(4, "0")}`;

          // Create sale transaction
          const sale = transactionRepo.create({
            documentNumber,
            type: TransactionType.SALE,
            status: TransactionStatus.CONFIRMED,
            customerId: quotation.customerId,
            userId: quotation.userId,
            amount: quotation.amount,
            invoiceDocument: `https://multimedia-service/docs/factura-${i + 1}.pdf`,
            invoiceFolio,
            transformedBy: adminUser.id,
            transformedAt: new Date(),
            originalQuotationId: quotation.id,
            metadata: quotation.metadata,
          });

          const savedSale = await transactionRepo.save(sale);

          // Create debt commitment
          const commitment = debtCommitmentRepo.create({
            transactionId: savedSale.id,
            dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // +30 días
            amount: quotation.amount,
            status: "PENDING" as any,
            paymentMethod: PaymentMethod.TRANSFER,
          });

          await debtCommitmentRepo.save(commitment);

          // Create ledger entries
          const netAmount =
            (quotation.metadata as any)?.netAmount ||
            quotation.amount / (1 + VAT_RATE);
          const taxAmount =
            (quotation.metadata as any)?.taxAmount ||
            quotation.amount - netAmount;

          const ledgerEntries = [
            // Credit: Sales
            ledgerRepo.create({
              accountCode: AccountCodes.SALES,
              debit: 0,
              credit: netAmount,
              transactionId: savedSale.id,
              customerId: quotation.customerId,
              description: `Venta ${documentNumber} (convertida de ${quotation.documentNumber})`,
            }),
            // Credit: VAT Payable
            ledgerRepo.create({
              accountCode: AccountCodes.VAT_PAYABLE,
              debit: 0,
              credit: taxAmount,
              transactionId: savedSale.id,
              description: `IVA Venta ${documentNumber}`,
            }),
            // Debit: Accounts Receivable
            ledgerRepo.create({
              accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
              debit: quotation.amount,
              credit: 0,
              transactionId: savedSale.id,
              customerId: quotation.customerId,
              description: `Cta. Cte. ${documentNumber} (Factura ${invoiceFolio})`,
            }),
          ];

          await ledgerRepo.save(ledgerEntries);

          // Update customer balance
          const customerRepository = dataSource.getRepository(Customer);
          const updatedCustomer = await customerRepository.findOne({
            where: { id: quotation.customerId },
          });
          if (updatedCustomer) {
            updatedCustomer.currentBalance =
              (updatedCustomer.currentBalance ?? 0) + quotation.amount;
            await customerRepository.save(updatedCustomer);
          }

          // Mark quotation as archived
          quotation.status = TransactionStatus.ARCHIVED;
          await transactionRepo.save(quotation);

          // Create audit log
          await quotationTransformationRepo.save({
            quotationId: quotation.id,
            newSaleId: savedSale.id,
            userId: adminUser.id,
            invoiceFolio,
            documentUrl: `https://multimedia-service/docs/factura-${i + 1}.pdf`,
            transformedAt: new Date(),
          });
        }

        console.log(
          `✅ Converted ${quotationsToConvert.length} quotations to SALE transactions`,
        );
      } else {
        console.log(
          `⚠️  QUOTATION transactions already exist (${existingQuotations.length} quotations), skipping creation`,
        );
      }
    }

    console.log("🎉 Seed completed successfully!");
  } catch (error) {
    console.error("❌ Error during seed:", error);
    throw error;
  } finally {
    // Close database connection
    if (dataSource.isInitialized) {
      await dataSource.destroy();
      console.log("✅ Database connection closed");
    }
  }
}

// Run seed
seed()
  .then(() => {
    console.log("✨ Seed script finished");
    process.exit(0);
  })
  .catch((error) => {
    console.error("💥 Seed script failed:", error);
    process.exit(1);
  });
