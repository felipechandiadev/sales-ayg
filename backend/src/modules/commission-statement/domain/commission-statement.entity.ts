import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, OneToMany, JoinColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { Seller, CommissionType } from '../../seller/domain/seller.entity';
import type { PlanSnapshot } from '../../seller/application/commission-calculator.service';

export enum StatementStatus {
  /** Generada y revisable; se puede regenerar o eliminar. */
  DRAFT = 'DRAFT',
  /** Aprobada: ya está contabilizada como comisión por pagar y no cambia. */
  APPROVED = 'APPROVED',
  /** Pagada al vendedor. */
  PAID = 'PAID',
}

export enum StatementLineKind {
  SALE = 'SALE',
  PAYMENT = 'PAYMENT',
  CREDIT_NOTE = 'CREDIT_NOTE',
  /** Diferencia de una liquidación anterior ya aprobada, por documentos anulados o notas de crédito posteriores. */
  ADJUSTMENT = 'ADJUSTMENT',
}

const decimalTransformer = {
  to: (value?: number | null) => value ?? null,
  from: (value?: string | null) => (value === null || value === undefined ? null : Number(value)),
};

/**
 * Liquidación mensual de comisión de un vendedor: una foto del mes, que no se reescribe una vez aprobada.
 * Guarda el tipo, el porcentaje y el plan que se usaron, y el detalle por documento.
 */
@Entity('commission_statements')
@Index('uq_commission_statement_seller_period', ['sellerId', 'period'], { unique: true })
@Index('idx_commission_statement_status', ['status'])
@Index('idx_commission_statement_period', ['period'])
export class CommissionStatement {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Formato COM-000001 */
  @Column({ type: 'varchar', length: 50, unique: true })
  documentNumber!: string;

  @ManyToOne(() => Seller, { nullable: false })
  @JoinColumn({ name: 'sellerId' })
  seller!: Seller;

  @Column({ type: 'uuid' })
  sellerId!: string;

  /** Mes liquidado, YYYY-MM (hora de Santiago). */
  @Column({ type: 'varchar', length: 7 })
  period!: string;

  @Column({ type: 'varchar', length: 20, default: StatementStatus.DRAFT })
  status!: StatementStatus;

  @Column({ type: 'varchar', length: 20 })
  commissionType!: CommissionType;

  /** Porcentaje plano vigente al generar (referencia: con plan, la comisión sale de los tramos). */
  @Column({ type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  percentage!: number;

  @Column({ type: 'uuid', nullable: true })
  planId?: string | null;

  @Column({ type: 'varchar', length: 100, nullable: true })
  planName?: string | null;

  /** Plan con sus tramos y la meta usada. Permite recalcular el mes con los mismos parámetros. */
  @Column({ type: 'json', nullable: true })
  planSnapshot?: PlanSnapshot | null;

  @Column({ type: 'decimal', precision: 7, scale: 1, nullable: true, transformer: decimalTransformer })
  attainmentPercent?: number | null;

  @Column({ type: 'integer' })
  netSales!: number;

  @Column({ type: 'integer' })
  creditNotesNet!: number;

  @Column({ type: 'integer' })
  netCollected!: number;

  /** Base neta sobre la que se calculó la comisión. */
  @Column({ type: 'integer' })
  base!: number;

  /** Comisión del mes. */
  @Column({ type: 'integer' })
  commissionAmount!: number;

  /** Ajustes de liquidaciones anteriores incluidos en esta (puede ser negativo). */
  @Column({ type: 'integer', default: 0 })
  adjustmentsAmount!: number;

  /** Lo que se paga: comisión del mes más ajustes. Nunca negativo. */
  @Column({ type: 'integer' })
  totalAmount!: number;

  @Column({ type: 'uuid', nullable: true })
  generatedByUserId?: string | null;

  @Column({ type: 'uuid', nullable: true })
  approvedByUserId?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  approvedAt?: Date | null;

  @Column({ type: 'uuid', nullable: true })
  paidByUserId?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  paidAt?: Date | null;

  /** Referencia del pago (número de transferencia, etc.). */
  @Column({ type: 'varchar', length: 100, nullable: true })
  paymentReference?: string | null;

  @OneToMany(() => CommissionStatementLine, (line) => line.statement)
  lines?: CommissionStatementLine[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

@Entity('commission_statement_lines')
@Index('idx_commission_statement_line_statement', ['statementId'])
export class CommissionStatementLine {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => CommissionStatement, (statement) => statement.lines, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'statementId' })
  statement!: CommissionStatement;

  @Column({ type: 'uuid' })
  statementId!: string;

  @Column({ type: 'varchar', length: 20 })
  kind!: StatementLineKind;

  @Column({ type: 'uuid', nullable: true })
  transactionId?: string | null;

  @Column({ type: 'varchar', length: 50, nullable: true })
  documentNumber?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  documentDate?: Date | null;

  /** Aporte neto a la base (con signo: las notas de crédito restan). 0 en ajustes. */
  @Column({ type: 'integer', default: 0 })
  net!: number;

  /** Comisión de la línea. Nulo con plan escalonado: los tramos se aplican al total del mes, no a cada documento. */
  @Column({ type: 'decimal', precision: 14, scale: 2, nullable: true, transformer: decimalTransformer })
  commissionAmount?: number | null;

  /** En ajustes: la liquidación anterior que se corrige. */
  @Column({ type: 'uuid', nullable: true })
  sourceStatementId?: string | null;

  @Column({ type: 'text', nullable: true })
  note?: string | null;
}
