import 'reflect-metadata';
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    JoinColumn,
} from 'typeorm';
import { Unit } from '../../unit/domain/unit.entity';

@Entity('products')
export class Product {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 255 })
    name!: string; // Ej: Arroz Grado 1 - Selección Especial

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'varchar', length: 50, unique: true })
    sku!: string; // Código único de producto

    @Column({
        type: 'decimal',
        precision: 12,
        scale: 2,
        default: 0,
        transformer: {
            to: (value?: number | null) => (value ?? null),
            from: (value?: string | null) => (value === null || value === undefined ? null : Number(value)),
        },
    })
    pricePerUnit!: number; // Precio basado en la unidad de medida

    @ManyToOne(() => Unit, { eager: true })
    @JoinColumn({ name: 'unitId' })
    unit!: Unit; // Referencia a la unidad (Kg, Saco 25kg, etc.)

    @Column({ type: 'varchar', nullable: true })
    imageUrl?: string; // URL pública del archivo en Cloudflare R2

    @Column({ type: 'varchar', nullable: true })
    imageKey?: string; // Nombre del archivo en el bucket (para borrarlo o editarlo)

    @Column({ type: 'boolean', default: true })
    active!: boolean;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn()
    deletedAt?: Date;
}
