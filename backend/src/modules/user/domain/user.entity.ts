import "reflect-metadata";
import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, DeleteDateColumn } from "typeorm";
import { Person } from '../../person/domain/person.entity';

export enum UserRole {
    ADMIN = 'ADMIN',
    OPERATOR = 'SELLER'
}

@Entity("users")
export class User {
    @PrimaryGeneratedColumn("uuid")
    id!: string;

    @Column("varchar")
    userName!: string;

    @Column("varchar")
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
