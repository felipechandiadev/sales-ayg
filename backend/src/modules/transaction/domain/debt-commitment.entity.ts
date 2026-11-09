import 'reflect-metadata';
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
    Index,
} from 'typeorm';
import { Transaction } from './transaction.entity';
import { PaymentMethod, DebtStatus } from '@shared/enums/transaction.enums';

const decimalTransformer = {
    to: (value?: number | null) => (value ?? null),
    from: (value?: string | null) =>
        value === null || value === undefined ? null : Number(value),
};

@Entity('debt_commitments')
@Index('idx_debt_status', ['status'])
@Index('idx_debt_due_date', ['dueDate'])
export class DebtCommitment {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @ManyToOne(() => Transaction, (transaction) => transaction.debtCommitments)
    @JoinColumn({ name: 'transactionId' })
    transaction!: Transaction;

    @Column({ type: 'uuid' })
    transactionId!: string;

    @Column({ type: 'date' })
    dueDate!: Date;

    @Column({ type: 'varchar', length: 20, nullable: true })
    @Index('idx_debt_document_number')
    documentNumber?: string;

    @Column({
        type: 'integer',
    })
    amount!: number;

    @Column({ type: 'varchar', default: DebtStatus.PENDING })
    status!: DebtStatus;

    @Column({ type: 'varchar', nullable: true })
    paymentMethod?: PaymentMethod;

    @Column({ type: 'varchar', length: 100, nullable: true })
    referenceNumber?: string; // Número de cheque u otra referencia

    @Column({ type: 'uuid', nullable: true })
    paymentTransactionId?: string; // ID de la transacción de pago

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;
}
