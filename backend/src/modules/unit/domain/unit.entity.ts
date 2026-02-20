import 'reflect-metadata';
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    ManyToOne,
    OneToMany,
    JoinColumn,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
    Index,
} from 'typeorm';
import { Product } from '../../product/domain/product.entity';

// Enum to classify if it is mass, volume, etc.
export enum UnitDimension {
    MASS = 'MASS',
    VOLUME = 'VOLUME',
    COUNT = 'COUNT', // Useful for "units" or "packages"
}

// Transformer to handle PostgreSQL decimal precision to JS number
const decimalTransformer = {
    to: (value?: number | null) => (value ?? null),
    from: (value?: string | null) => (value === null || value === undefined ? null : Number(value)),
};

@Index('uq_units_symbol', ['symbol'], { unique: true })
@Entity('units')
export class Unit {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    @Column({ type: 'varchar', length: 100 })
    name!: string; // Example: "Saco 25kg" or "Kilogramo"

    @Column({ type: 'varchar', length: 10 })
    symbol!: string; // Example: "sk25" or "kg"

    @Column({ type: 'varchar' })
    dimension!: UnitDimension;

    @Column({
        type: 'decimal',
        precision: 18,
        scale: 9,
        transformer: decimalTransformer,
    })
    conversionFactor!: number; // Key factor to convert to base unit

    @Column({ type: 'boolean', default: true })
    allowDecimals!: boolean; // False for packages (no 0.5 bags)

    @Column({ type: 'boolean', default: false })
    isBase!: boolean; // Indicates reference unit (e.g., kg)

    @Column({ type: 'varchar', length: 36, name: 'base_unit_id', nullable: true })
    baseUnitId?: string | null;

    // Recursive relation for derived units
    @ManyToOne(() => Unit, (unit) => unit.derivedUnits, {
        nullable: true,
        onDelete: 'RESTRICT',
    })
    @JoinColumn({ name: 'base_unit_id' })
    baseUnit?: Unit | null;

    @OneToMany(() => Unit, (unit) => unit.baseUnit)
    derivedUnits!: Unit[];

    // Relación con productos que usan esta unidad
    @OneToMany(() => Product, (product) => product.unit)
    products!: Product[];

    @Column({ type: 'boolean', default: true })
    active!: boolean;

    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn()
    deletedAt?: Date;
}
