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
import { Category } from '../../category/domain/category.entity';

@Entity('products')
export class Product {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 255, unique: true })
    name!: string; // Ej: Arroz Grado 1 - Selección Especial

    @Column({ type: 'text', nullable: true })
    description?: string;

    @Column({ type: 'varchar', length: 50, unique: true, nullable: true })
    sku?: string; // Código único de producto (se genera automáticamente)

    @Column({
        type: 'decimal',
        precision: 12,
        scale: 2,
        default: 0,
        nullable: true,
        transformer: {
            to: (value?: number | null) => (value ?? null),
            from: (value?: string | null) => (value === null || value === undefined ? null : Number(value)),
        },
    })
    price?: number; // Precio del producto

    @Column({ type: 'uuid', nullable: false })
    unitId!: string; // ID de la unidad de medida (requerido)

    @ManyToOne(() => Unit, (unit) => unit.products, { eager: true, onDelete: 'RESTRICT' })
    @JoinColumn({ name: 'unitId' })
    unit!: Unit; // Referencia a la unidad de medida (Kg, Saco 25kg, etc.)

    @Column({ type: 'uuid', nullable: true })
    categoryId?: string;

    @ManyToOne(() => Category, (category) => category.products, { nullable: true, onDelete: 'SET NULL' })
    @JoinColumn({ name: 'categoryId' })
    category?: Category; // Categoría del producto

    @Column({ type: 'varchar', nullable: true })
    imageUrl?: string; // URL pública del archivo en Cloudflare R2

    @Column({ type: 'varchar', nullable: true })
    imageKey?: string; // Nombre del archivo en el bucket (para borrarlo o editarlo)

    // Código de barras del producto. Se almacena como string único opcional
    @Column({ type: 'varchar', length: 100, unique: true, nullable: true })
    barcode?: string;

    @Column({ type: 'boolean', default: true })
    active!: boolean;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn()
    deletedAt?: Date;
}
