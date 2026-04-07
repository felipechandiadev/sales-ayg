import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, DataSource, EntityManager } from 'typeorm';
import { Transaction } from '../domain/transaction.entity';
import { DocumentNumberSequence } from '../domain/document-number-sequence.entity';
import { DebtCommitment } from '../domain/debt-commitment.entity';
import { Ledger } from '../domain/ledger.entity';
import { QuotationTransformation } from '../domain/quotation-transformation.entity';
import { Customer } from '../../customer/domain/customer.entity';
import { AccountCodes, VAT_RATE } from '@shared/constants/account-codes';
import { TransactionType, TransactionStatus, PaymentMethod, DebtStatus } from '@shared/enums/transaction.enums';
import { DateTimeUtil } from '@shared/utils/date-time.util';

/**
 * Use Case: Convert quotation to sale
 * Responsible for transforming a quotation/sale order into a confirmed sale
 */
@Injectable()
export class ConvertQuotationToSaleService {
  constructor(
    @InjectRepository(Transaction)
    private readonly transactionRepo: Repository<Transaction>,
    @InjectRepository(DocumentNumberSequence)
    private readonly sequenceRepo: Repository<DocumentNumberSequence>,
    @InjectRepository(DebtCommitment)
    private readonly debtRepo: Repository<DebtCommitment>,
    @InjectRepository(Ledger)
    private readonly ledgerRepo: Repository<Ledger>,
    @InjectRepository(QuotationTransformation)
    private readonly quotationTransformationRepo: Repository<QuotationTransformation>,
    @InjectRepository(Customer)
    private readonly customerRepo: Repository<Customer>,
    private readonly dataSource: DataSource,
  ) {}

  private async generateDocumentNumber(prefix: string, manager: EntityManager): Promise<string> {
    // Usar tabla de secuencias con lock para evitar race conditions
    // Esto garantiza unicidad del documentNumber aunque haya transacciones concurrentes
    
    // 1. SELECT ... FOR UPDATE para bloquear la fila de secuencia
    let sequence = await manager.getRepository(DocumentNumberSequence)
      .createQueryBuilder('s')
      .where('s.prefix = :prefix', { prefix })
      .setLock('pessimistic_write')
      .getOne();

    // 2. Si no existe, crear el registro de secuencia
    if (!sequence) {
      sequence = new DocumentNumberSequence();
      sequence.prefix = prefix;
      sequence.next_value = 1;
      await manager.getRepository(DocumentNumberSequence).save(sequence);
    }

    // 3. Generar el número con el valor actual y luego incrementar
    const documentNumber = `${prefix}-${String(sequence.next_value).padStart(6, '0')}`;
    
    // 4. Incrementar el contador en la tabla
    sequence.next_value = sequence.next_value + 1;
    await manager.getRepository(DocumentNumberSequence).save(sequence);

    return documentNumber;
  }

  async execute(
    quotationId: string,
    invoiceFolio: string,
    documentUrl: string,
    userId: string,
  ): Promise<{ success: boolean; saleId: string; message: string }> {
    return (await this.dataSource.transaction(async (manager) => {
      // Bloquear la fila primero (sin joins que usa LEFT JOIN con nullable columns)
      const quotationLocked = await manager.getRepository(Transaction)
        .createQueryBuilder('t')
        .where('t.id = :id', { id: quotationId })
        .setLock('pessimistic_write')
        .getOne();
        
      if (!quotationLocked) throw new NotFoundException('Nota de venta no encontrada');
      
      // Cargar con relaciones (sin lock para evitar error con LEFT JOIN nullable)
      const quotation = await manager.getRepository(Transaction)
        .createQueryBuilder('t')
        .leftJoinAndSelect('t.customer', 'customer')
        .leftJoinAndSelect('t.debtCommitments', 'debtCommitments')
        .where('t.id = :id', { id: quotationId })
        .getOne();
      
      if (!quotation) throw new NotFoundException('Nota de venta no encontrada (segunda consulta)');
      
      if (quotation.type !== TransactionType.QUOTATION && quotation.type !== TransactionType.SALE_ORDER) {
        throw new BadRequestException('Solo se pueden convertir notas de venta (QUOTATION o SALE_ORDER)');
      }
      
      // Verificar que no haya sido convertida antes
      if (quotation.status === TransactionStatus.ARCHIVED) {
        throw new BadRequestException('Esta nota de venta ya ha sido convertida a venta');
      }
      
      if (quotation.status !== TransactionStatus.PENDING && quotation.status !== TransactionStatus.OPEN) {
        throw new BadRequestException('Esta nota de venta no está disponible para convertir (estado: ' + quotation.status + ')');
      }

      const customer = quotation.customer;
      if (!customer) throw new NotFoundException('Cliente de la nota no encontrado');

      const documentNumber = await this.generateDocumentNumber('VTA', manager);

      const sale = manager.getRepository(Transaction).create({
        documentNumber,
        type: TransactionType.SALE,
        status: TransactionStatus.CONFIRMED,
        customerId: customer.id,
        userId: quotation.userId,
        amount: quotation.amount,
        invoiceDocument: documentUrl,
        invoiceFolio,
        transformedBy: userId,
        transformedAt: DateTimeUtil.now().toJSDate(),
        originalQuotationId: quotationId,
        metadata: quotation.metadata,
      });

      const savedSale = await manager.getRepository(Transaction).save(sale);

      const metadata = quotation.metadata as any;
      const paymentTerms = metadata?.paymentTerms || [];

      if (paymentTerms.length === 0) {
        const commitment = manager.getRepository(DebtCommitment).create({
          transactionId: savedSale.id,
          dueDate: DateTimeUtil.plus(DateTimeUtil.now(), { days: 30 }).toJSDate(),
          amount: quotation.amount,
          status: DebtStatus.PENDING,
          paymentMethod: PaymentMethod.TRANSFER,
        });
        await manager.getRepository(DebtCommitment).save(commitment);
      } else {
        for (const term of paymentTerms) {
          const commitment = manager.getRepository(DebtCommitment).create({
            transactionId: savedSale.id,
            dueDate: term.dueDate 
              ? new Date(term.dueDate)
              : DateTimeUtil.plus(DateTimeUtil.now(), { days: 30 }).toJSDate(),
            amount: term.amount,
            status: DebtStatus.PENDING,
            paymentMethod: term.paymentMethod || PaymentMethod.TRANSFER,
            referenceNumber: term.metadata?.checkNumber,
          });
          await manager.getRepository(DebtCommitment).save(commitment);
        }
      }

      const netAmount = metadata?.netAmount ?? quotation.amount / (1 + VAT_RATE);
      const taxAmount = metadata?.taxAmount ?? quotation.amount - netAmount;

      const ledgerEntries = [];
      ledgerEntries.push(manager.getRepository(Ledger).create({
        accountCode: AccountCodes.SALES,
        debit: 0,
        credit: netAmount,
        transactionId: savedSale.id,
        customerId: customer.id,
        description: `Venta ${documentNumber} (convertida de ${quotation.documentNumber})`,
      }));
      ledgerEntries.push(manager.getRepository(Ledger).create({
        accountCode: AccountCodes.VAT_PAYABLE,
        debit: 0,
        credit: taxAmount,
        transactionId: savedSale.id,
        description: `IVA Venta ${documentNumber}`,
      }));
      ledgerEntries.push(manager.getRepository(Ledger).create({
        accountCode: AccountCodes.ACCOUNTS_RECEIVABLE,
        debit: quotation.amount,
        credit: 0,
        transactionId: savedSale.id,
        customerId: customer.id,
        description: `Cta. Cte. ${documentNumber} (Factura ${invoiceFolio})`,
      }));
      await manager.getRepository(Ledger).save(ledgerEntries);

      customer.currentBalance = (customer.currentBalance ?? 0) + quotation.amount;
      await manager.getRepository(Customer).save(customer);

      quotation.status = TransactionStatus.ARCHIVED;
      await manager.getRepository(Transaction).save(quotation);

      const QuotationTransformationRepo = manager.getRepository(QuotationTransformation);
      await QuotationTransformationRepo.save({
        quotationId,
        newSaleId: savedSale.id,
        userId,
        invoiceFolio,
        documentUrl,
        transformedAt: new Date(),
      });

      return {
        success: true,
        saleId: savedSale.id,
        message: `Nota de venta ${quotation.documentNumber} transformada exitosamente a venta ${documentNumber}`,
      };
    })) as any;
  }
}
