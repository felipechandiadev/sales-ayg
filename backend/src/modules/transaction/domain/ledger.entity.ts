import 'reflect-metadata';
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    Index,
} from 'typeorm';
import { Transaction } from './transaction.entity';

const decimalTransformer = {
    to: (value?: number | null) => (value ?? null),
    from: (value?: string | null) =>
        value === null || value === undefined ? null : Number(value),
};

@Entity('ledger')
@Index('idx_ledger_account', ['accountCode'])
@Index('idx_ledger_transaction', ['transactionId'])
@Index('idx_ledger_customer', ['customerId'])
export class Ledger {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 20 })
    accountCode!: string; // Plan de cuentas: 1.1.01, 1.1.02, etc.

    @Column({
        type: 'integer',
        default: 0,
    })
    debit!: number;

    @Column({
        type: 'integer',
        default: 0,
    })
    credit!: number;

    /** Nulo en asientos que no nacen de una transacción de venta, como los de liquidaciones de comisión. */
    @ManyToOne(() => Transaction, (transaction) => transaction.ledgerEntries, { nullable: true })
    @JoinColumn({ name: 'transactionId' })
    transaction?: Transaction | null;

    @Column({ type: 'uuid', nullable: true })
    transactionId?: string | null;

    /** Liquidación de comisión que originó el asiento, si corresponde. */
    @Column({ type: 'uuid', nullable: true })
    commissionStatementId?: string | null;

    @Column({ type: 'uuid', nullable: true })
    customerId?: string; // Para auxiliares de cuenta corriente

    @Column({ type: 'text', nullable: true })
    description?: string; // Descripción del asiento

    @CreateDateColumn()
    createdAt!: Date;
}
