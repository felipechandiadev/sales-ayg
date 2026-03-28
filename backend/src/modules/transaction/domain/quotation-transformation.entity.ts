import 'reflect-metadata';
import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    Index,
} from 'typeorm';

/**
 * Registra el historial de transformaciones: Quotation → Sale
 * Propósito: Auditoría y trazabilidad de cuándo y quién transformó notas de venta
 */
@Entity('quotation_transformations')
@Index('idx_quotation_id', ['quotationId'])
@Index('idx_sale_id', ['newSaleId'])
export class QuotationTransformation {
    @PrimaryGeneratedColumn('uuid')
    id!: string;

    /**
     * ID de la quotation original (Transaction con type=QUOTATION)
     */
    @Column({ type: 'uuid' })
    quotationId!: string;

    /**
     * ID de la nueva sale (Transaction con type=SALE)
     */
    @Column({ type: 'uuid' })
    newSaleId!: string;

    /**
     * UUID del usuario que realizó la transformación
     */
    @Column({ type: 'uuid' })
    userId!: string;

    /**
     * Folio de factura asignado durante la transformación
     */
    @Column({ type: 'varchar', length: 50 })
    invoiceFolio!: string;

    /**
     * URL del documento de factura (PDF/imagen) desde servicio multimedia
     */
    @Column({ type: 'text' })
    documentUrl!: string;

    /**
     * Timestamp de creación (cuándo ocurrió la transformación)
     */
    @CreateDateColumn()
    transformedAt!: Date;
}
