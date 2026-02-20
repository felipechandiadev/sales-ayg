import {
    Entity,
    PrimaryGeneratedColumn,
    Column,
    CreateDateColumn,
    UpdateDateColumn,
    DeleteDateColumn,
} from "typeorm";
import { PersonBankAccount } from "../../person/domain/person.entity";

@Entity("companies")
export class Company {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column({ type: "varchar", length: 255 })
    razonSocial!: string; // Nombre legal de la Arrocera [cite: 8]

    @Column({ type: "varchar", length: 15, unique: true })
    rut!: string; // RUT legal (ej: 76.XXX.XXX-X)

    @Column({ type: "text", nullable: true })
    giro?: string; // Actividad economica segun estandar de Chile

    @Column({ type: "text" })
    direccionLegal!: string; // Direccion completa [cite: 3, 4]

    @Column({ type: "varchar", length: 50, nullable: true })
    telefono?: string; // Telefono oficial de contacto [cite: 6]

    @Column({ type: "varchar", length: 100, nullable: true })
    emailCorporativo?: string; // Email para estados de cuenta automaticos [cite: 5]

    /**
     * Cuentas Bancarias en formato JSON.
     * Almacena un arreglo de objetos tipo PersonBankAccount.
     */
    @Column({ type: "json", nullable: true })
    bankAccounts!: PersonBankAccount[];

    @Column({ type: "text", nullable: true })
    logoUrl?: string; // URL para logos en reportes y facturas [cite: 89]

    // Timestamps de auditoria
    @CreateDateColumn()
    createdAt!: Date;

    @UpdateDateColumn()
    updatedAt!: Date;

    @DeleteDateColumn()
    deletedAt?: Date;
}
