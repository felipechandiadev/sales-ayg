import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, Index } from 'typeorm';
import { User } from '../../user/domain/user.entity';

export enum CashSettlementStatus {
  PENDING = 'PENDING', // El vendedor la declaró; falta que el administrador la revise
  CONFIRMED = 'CONFIRMED', // El administrador recibió el dinero
  REJECTED = 'REJECTED', // El administrador la rechazó; el dinero vuelve a quedar en poder del vendedor
}

/**
 * Rendición de caja: el vendedor declara que entregó el efectivo y los cheques que cobró.
 *
 * Es un control de custodia, no un asiento contable: el cobro ya quedó contabilizado cuando se registró
 * el pago del cliente. Por eso no genera movimientos en el libro diario.
 */
@Entity('cash_settlements')
@Index('idx_cash_settlement_seller', ['sellerUserId'])
@Index('idx_cash_settlement_status', ['status'])
export class CashSettlement {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  /** Formato LIQ-000001 */
  @Column({ type: 'varchar', length: 50, unique: true })
  documentNumber!: string;

  @ManyToOne(() => User, { nullable: false })
  @JoinColumn({ name: 'sellerUserId' })
  seller!: User;

  @Column({ type: 'uuid' })
  sellerUserId!: string;

  /** Monto que el vendedor declara entregar (pesos). */
  @Column({ type: 'integer' })
  amount!: number;

  /** Lo que el sistema calculaba que tenía en su poder al momento de rendir. */
  @Column({ type: 'integer' })
  expectedAmount!: number;

  /** expectedAmount - amount. Mayor que 0 = faltante declarado. */
  @Column({ type: 'integer' })
  difference!: number;

  @Column({ type: 'varchar', length: 20, default: CashSettlementStatus.PENDING })
  status!: CashSettlementStatus;

  @Column({ type: 'text', nullable: true })
  notes?: string | null;

  @Column({ type: 'json', nullable: true })
  mediaIds?: string[] | null;

  @Column({ type: 'uuid', nullable: true })
  reviewedByUserId?: string | null;

  @Column({ type: 'timestamp', nullable: true })
  reviewedAt?: Date | null;

  @Column({ type: 'text', nullable: true })
  rejectionReason?: string | null;

  @CreateDateColumn()
  createdAt!: Date;
}
