import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, OneToMany, ManyToOne, JoinColumn, CreateDateColumn, UpdateDateColumn, Index } from 'typeorm';

const decimalTransformer = {
  to: (value?: number | null) => value ?? null,
  from: (value?: string | null) => (value === null || value === undefined ? null : Number(value)),
};

/**
 * Plan de comisión escalonado. Reemplaza el porcentaje plano de un vendedor: el % que se paga depende de qué
 * tan cerca está de su meta del mes (ventas o cobranza, según el tipo de comisión del vendedor).
 * Los tramos son marginales: cada tramo paga su % solo sobre la parte de la base que cae dentro de él.
 */
@Entity('commission_plans')
export class CommissionPlan {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('uq_commission_plan_name', { unique: true })
  @Column({ type: 'varchar', length: 100 })
  name!: string;

  @Column({ type: 'text', nullable: true })
  description?: string | null;

  /** Bono fijo en pesos que se suma al cumplir el 100% de la meta. 0 = sin bono. */
  @Column({ type: 'integer', default: 0 })
  bonusAmount!: number;

  @OneToMany(() => CommissionTier, (tier) => tier.plan, { cascade: true })
  tiers!: CommissionTier[];

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;
}

/** Tramo de un plan: desde `fromPercent` % de cumplimiento de la meta, se paga `percentage` % de comisión. */
@Entity('commission_tiers')
@Index('uq_commission_tier', ['planId', 'fromPercent'], { unique: true })
export class CommissionTier {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => CommissionPlan, (plan) => plan.tiers, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'planId' })
  plan!: CommissionPlan;

  @Column({ type: 'uuid' })
  planId!: string;

  /** Cumplimiento de la meta, en %, desde el que rige el tramo (inclusive). El primer tramo parte en 0. */
  @Column({ type: 'decimal', precision: 6, scale: 2, transformer: decimalTransformer })
  fromPercent!: number;

  /** Porcentaje de comisión del tramo. */
  @Column({ type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  percentage!: number;
}
