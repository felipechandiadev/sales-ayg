import { Entity, PrimaryGeneratedColumn, Column, ManyToOne, Index, CreateDateColumn, JoinColumn } from 'typeorm';
import { User } from '../../user/domain/user.entity';

/**
 * Refresh token de una sesión. Se guarda solo el hash (SHA-256): con la base de datos no se puede
 * reconstruir un token válido. Cada uso lo rota: el anterior queda revocado y se emite otro de la
 * misma familia. Si un token ya revocado se presenta de nuevo, se revoca toda la familia.
 */
@Entity('refresh_tokens')
export class RefreshToken {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @ManyToOne(() => User, { onDelete: 'CASCADE', nullable: false })
  @JoinColumn({ name: 'userId', foreignKeyConstraintName: 'FK_refresh_tokens_user' })
  user!: User;

  @Index('idx_refresh_tokens_user')
  @Column('uuid')
  userId!: string;

  /** Todas las rotaciones de un mismo inicio de sesión comparten familia. */
  @Index('idx_refresh_tokens_family')
  @Column('uuid')
  familyId!: string;

  @Index('uq_refresh_tokens_hash', { unique: true })
  @Column('varchar', { length: 64 })
  tokenHash!: string;

  @Column('timestamptz')
  expiresAt!: Date;

  @Column('timestamptz', { nullable: true })
  revokedAt?: Date | null;

  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;
}
