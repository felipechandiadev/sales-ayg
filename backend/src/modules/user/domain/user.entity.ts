import "reflect-metadata";
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, DeleteDateColumn } from "typeorm";
import { Person } from '../../person/domain/person.entity';

export enum UserRole {
    ADMIN = 'ADMIN',
    SELLER = 'SELLER'
}

@Entity("users")
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column("varchar")
    userName!: string;

    /**
     * Hash de la contraseña. `select: false`: no se carga ni se devuelve en las respuestas de la API
     * (por ejemplo, vía relaciones eager). Solo el login y el cambio de contraseña la piden explícitamente.
     */
    @Column("varchar", { select: false })
    pass!: string;


    @Column("varchar")
    mail!: string;

    @Column("varchar")
    rol!: UserRole;

    @ManyToOne(() => Person, { nullable: true, onDelete: 'SET NULL' })
    person?: Person;

    @DeleteDateColumn()
    deletedAt?: Date;
}
