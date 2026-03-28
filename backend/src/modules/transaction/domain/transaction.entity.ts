import 'reflect-metadata';
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    OneToMany,
    CreateDateColumn,
    JoinColumn,
    Index,
} from 'typeorm';
import { Customer } from '../../customer/domain/customer.entity';
import { User } from '../../user/domain/user.entity';
import { DebtCommitment } from './debt-commitment.entity';
import { Ledger } from './ledger.entity';
import { TransactionType, TransactionStatus, PaymentMethod } from '@shared/enums/transaction.enums';

// Transformer para manejar decimales con precisión
const decimalTransformer = {
    to: (value?: number | null) => (value ?? null),
    from: (value?: string | null) =>
        value === null || value === undefined ? null : Number(value),
};

@Entity('transactions')
@Index('idx_transaction_document', ['documentNumber'], { unique: true })
@Index('idx_transaction_customer', ['customerId'])
@Index('idx_transaction_type', ['type'])
export class Transaction {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 50, unique: true })
    documentNumber!: string; // Formato: PREFIX-000001

    @Column({ type: 'varchar' })
    type!: TransactionType;

    @Column({
        type: 'enum',
        enum: TransactionStatus,
        default: TransactionStatus.PENDING,
    })
    status!: TransactionStatus;

    /**
     * Fecha de vencimiento (usada en compromisos/DEBT_COMMITMENT)
     */
    @Column({ type: 'date', nullable: true })
    dueDate?: Date;

    @ManyToOne(() => Customer, { eager: true })
    @JoinColumn({ name: 'customerId' })
    customer!: Customer;

    @Column({ type: 'uuid' })
    customerId!: string;

    @ManyToOne(() => User, { eager: true })
    @JoinColumn({ name: 'userId' })
    user!: User;

    @Column({ type: 'uuid' })
    userId!: string;

    @Column({
        type: 'integer',
    })
    amount!: number;

    @Column({ type: 'varchar', nullable: true })
    paymentMethod?: PaymentMethod;

    @Column({ type: 'json', nullable: true })
    metadata?: {
        bank?: string;
        checkNumber?: string;
        dueDate?: string;
        items?: Array<{
            productId: string;
            productName: string;
            quantity: number;
            unitPrice: number;
            total: number;
        }>;
        netAmount?: number;
        taxAmount?: number;
        notes?: string;
        reason?: string; // For void transactions
    };

    @ManyToOne(() => Transaction, { nullable: true })
    @JoinColumn({ name: 'relatedTransactionId' })
    relatedTransaction?: Transaction;

    @Column({ type: 'uuid', nullable: true })
    relatedTransactionId?: string;

    @OneToMany(() => DebtCommitment, (commitment) => commitment.transaction, {
        cascade: true,
    })
    debtCommitments?: DebtCommitment[];

    @OneToMany(() => Ledger, (ledger) => ledger.transaction, { cascade: true })
    ledgerEntries?: Ledger[];

    @CreateDateColumn()
    createdAt!: Date;

    @Column({ type: 'boolean', default: false })
    isVoided!: boolean; // Para anulaciones

    /**
     * Documento de factura (PDF/imagen) - URL desde servicio multimedia
     * Solo present en transacciones type=SALE que fueron convertidas desde QUOTATION
     */
    @Column({ type: 'text', nullable: true })
    invoiceDocument?: string;

    /**
     * Folio de factura - único identificador de documento fiscal
     * Solo present en transacciones type=SALE que fueron convertidas desde QUOTATION
     */
    @Column({ type: 'varchar', length: 50, nullable: true })
    invoiceFolio?: string;

    /**
     * Usuario que transformó la quotation a sale
     */
    @Column({ type: 'uuid', nullable: true })
    transformedBy?: string;

    /**
     * Fecha/hora en que se transformó la quotation a sale
     */
    @Column({ type: 'timestamp', nullable: true })
    transformedAt?: Date;

    /**
     * Referencia a la quotation original si esta transacción fue creada desde una
     */
    @Column({ type: 'uuid', nullable: true })
    originalQuotationId?: string;
}
