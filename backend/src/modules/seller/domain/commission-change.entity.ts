import 'reflect-metadata';
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, JoinColumn, CreateDateColumn, Index } from 'typeorm';
import { Seller, CommissionType } from './seller.entity';

const decimalTransformer = {
  to: (value?: number | null) => value ?? null,
  from: (value?: string | null) => (value === null || value === undefined ? null : Number(value)),
};

/**
 * Cambio de la comisión de un vendedor (tipo y/o porcentaje). Es el registro auditable y la fuente de verdad
 * del historial: el cálculo de comisiones usa el porcentaje y el tipo que regían en la fecha de cada documento.
 *
 * `changedAt` es también la fecha de vigencia: el cambio rige desde que se guarda, nunca hacia atrás.
 * Las filas migradas del historial antiguo no tienen autor ni motivo.
 */
@Entity('commission_changes')
@Index('idx_commission_change_seller', ['sellerId', 'changedAt'])
export class CommissionChange {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Seller, { nullable: false, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'sellerId' })
  seller!: Seller;

  @Column({ type: 'uuid' })
  sellerId!: string;

  @Column({ type: 'varchar', length: 20 })
  oldType!: CommissionType;

  @Column({ type: 'varchar', length: 20 })
  newType!: CommissionType;

  @Column({ type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  oldPercentage!: number;

  @Column({ type: 'decimal', precision: 5, scale: 2, transformer: decimalTransformer })
  newPercentage!: number;

  /** Plan asignado antes y después del cambio (nulo = sin plan). */
  @Column({ type: 'uuid', nullable: true })
  oldPlanId?: string | null;

  @Column({ type: 'uuid', nullable: true })
  newPlanId?: string | null;

  /** Usuario administrador que hizo el cambio. Nulo en filas migradas. */
  @Column({ type: 'uuid', nullable: true })
  changedByUserId?: string | null;

  @Column({ type: 'text', nullable: true })
  reason?: string | null;

  @CreateDateColumn()
  changedAt!: Date;
}
