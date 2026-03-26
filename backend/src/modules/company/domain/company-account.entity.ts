import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    ManyToOne,
} from 'typeorm';
import { Company } from './company.entity';

@Entity('company_accounts')
export class CompanyAccount {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'uuid' })
    companyId!: string;

    @ManyToOne(() => Company, { onDelete: 'CASCADE' })
    company!: Company;

    @Column({ type: 'varchar', length: 50 })
    accountNumber!: string; // Número de cuenta bancaria

    @Column({ type: 'varchar', length: 100 })
    bankName!: string; // Nombre del banco (ej: Banco Chile, Santander, etc)

    @Column({ type: 'varchar', length: 150 })
    accountHolder!: string; // Titular de la cuenta

    @Column({
        type: 'enum',
        enum: ['Cuenta Corriente', 'Cuenta de Ahorro', 'Cuenta de Inversión'],
        default: 'Cuenta Corriente',
    })
    accountType!: 'Cuenta Corriente' | 'Cuenta de Ahorro' | 'Cuenta de Inversión';

    @Column({
        type: 'enum',
        enum: ['CLP', 'UF', 'USD', 'EUR'],
        default: 'CLP',
    })
    currency!: 'CLP' | 'UF' | 'USD' | 'EUR';

    @Column({ type: 'boolean', default: true })
    isActive!: boolean; // Cuenta activa para recibir pagos

    @Column({ type: 'text', nullable: true })
    notes?: string; // Notas adicionales

    // Timestamps de auditoria
    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn()
    deletedAt?: Date | null;
}
