import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';
import { Seller } from './seller.entity';

export enum GoalMetric {
  /** Ventas netas del mes (sin IVA, menos notas de crédito), en pesos. */
  SALES = 'SALES',
  /** Cobrado neto del mes (sin IVA), en pesos. */
  COLLECTION = 'COLLECTION',
  /** Clientes nuevos asignados al vendedor en el mes, en cantidad. */
  NEW_CUSTOMERS = 'NEW_CUSTOMERS',
}

/** Meta de un vendedor para un mes y una métrica. Hay una por vendedor, mes y métrica. */
@Entity('seller_goals')
@Index('idx_seller_goal_period', ['period'])
@Index('uq_seller_goal', ['sellerId', 'period', 'metric'], { unique: true })
export class SellerGoal {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Seller, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sellerId' })
  seller!: Seller;

  @Column({ type: 'uuid' })
  sellerId!: string;

  /** Mes calendario en formato YYYY-MM (hora de Santiago). */
  @Column({ type: 'varchar', length: 7 })
  period!: string;

  @Column({ type: 'varchar', length: 20 })
  metric!: GoalMetric;

  /** Monto en pesos, o cantidad para NEW_CUSTOMERS. */
  @Column({ type: 'integer' })
  targetAmount!: number;

  /** Último hito de avance (0, 50, 80 o 100) ya avisado al vendedor; evita avisar dos veces lo mismo. */
  @Column({ type: 'integer', default: 0 })
  notifiedMilestone!: number;

  @Column({ type: 'uuid', nullable: true })
  updatedByUserId?: string | null;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}
