import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  ManyToOne,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
} from 'typeorm';
import { Account } from './account.entity';

@Entity('journal_entries')
export class JournalEntry {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => Account, (account) => account.journalEntries)
  account!: Account;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  debit!: number;

  @Column({ type: 'decimal', precision: 12, scale: 2 })
  credit!: number;

  @Column({ type: 'text' })
  description!: string;

  @Column({ type: 'varchar', length: 50 })
  referenceType!: string;

  @Column({ type: 'varchar', length: 50 })
  referenceId!: string;

  @Column({ type: 'varchar', length: 50 })
  documentNumber!: string;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn()
  deletedAt?: Date;
}
