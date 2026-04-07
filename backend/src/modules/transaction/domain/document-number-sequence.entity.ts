import 'reflect-metadata';
import {
  Entity,
  PrimaryColumn,
  Column,
  UpdateDateColumn,
} from 'typeorm';

@Entity('document_number_sequences')
export class DocumentNumberSequence {
  @PrimaryColumn({ type: 'varchar', length: 20 })
  prefix!: string;

  @Column({ type: 'integer', default: 1 })
  next_value!: number;

  @UpdateDateColumn()
  updated_at!: Date;
}
