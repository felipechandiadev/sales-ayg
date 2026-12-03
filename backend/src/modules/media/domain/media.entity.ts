import {
  Entity,
  PrimaryGeneratedColumn,
  Column,
  CreateDateColumn,
  UpdateDateColumn,
  DeleteDateColumn,
  Index,
} from 'typeorm';

@Index(['entityType', 'entityId'])
@Index(['entityType'])
@Index(['storageType'])
@Index(['createdAt'])
@Entity('media')
export class Media {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Column({ type: 'varchar' })
  originalName!: string;

  @Column({ type: 'varchar' })
  fileName!: string;

  @Column({ type: 'varchar' })
  mimeType!: string;

  @Column({ type: 'bigint' })
  size!: number;

  @Column({ type: 'varchar', nullable: true })
  cloudflareUrl?: string;

  @Column({ type: 'varchar', nullable: true })
  localPath?: string;

  @Column({ type: 'varchar' })
  storageType!: 'CLOUDFLARE' | 'LOCAL';

  @Column({ type: 'varchar' })
  entityType!: string;

  @Column({ type: 'varchar' })
  entityId!: string;

  @Column({ type: 'json', nullable: true })
  metadata?: Record<string, unknown>;

  @CreateDateColumn()
  createdAt!: Date;

  @UpdateDateColumn()
  updatedAt!: Date;

  @DeleteDateColumn()
  deletedAt?: Date;
}
