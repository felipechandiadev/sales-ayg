import {
  Entity,
  PrimaryColumn,
  Column,
  OneToOne,
  JoinColumn,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { Person } from '../../person/domain/person.entity';
import { User } from '../../user/domain/user.entity';

// Transformer para manejar precisión decimal de PostgreSQL a número JS
const decimalTransformer = {
  to: (value?: number | null) => (value ?? null),
  from: (value?: string | null) =>
    value === null || value === undefined ? null : Number(value),
};

@Entity('customers')
export class Customer {
  @PrimaryColumn('uuid')
  id!: string; // El mismo ID de la Person asociada

  @OneToOne(() => Person, { eager: true, onDelete: 'CASCADE' })
  @JoinColumn({ name: 'id' })
  person!: Person;

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  creditLimit!: number; // Límite de crédito permitido

  @Column({
    type: 'decimal',
    precision: 12,
    scale: 2,
    default: 0,
    transformer: decimalTransformer,
  })
  currentBalance!: number; // Saldo actual (Deuda)

  @Column({ type: 'integer', default: 0 })
  paymentTermsDays!: number; // Días de plazo (ej: 15, 30 días)

  @ManyToOne(() => User, { nullable: true, onDelete: 'SET NULL' })
  assignedSeller?: User; // Vendedor asignado (para la App Mobile)

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn()
  deletedAt?: Date;
}
