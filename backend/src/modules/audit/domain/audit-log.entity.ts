import { Entity, PrimaryGeneratedColumn, Column, Index, CreateDateColumn } from 'typeorm';

/**
 * Registro de auditoría. Solo se agrega: la base rechaza UPDATE, DELETE y TRUNCATE (ver migración).
 * El actor se guarda como id y nombre sin clave foránea, para que el registro sobreviva a la baja del usuario.
 */
@Entity('audit_logs')
@Index('idx_audit_logs_entity', ['entityType', 'entityId'])
export class AuditLog {
  @PrimaryGeneratedColumn('uuid')
  id!: string;

  @Index('idx_audit_logs_created')
  @CreateDateColumn({ type: 'timestamptz' })
  createdAt!: Date;

  @Index('idx_audit_logs_actor')
  @Column('uuid', { nullable: true })
  actorId?: string | null;

  @Column('varchar', { length: 120, nullable: true })
  actorName?: string | null;

  @Column('varchar', { length: 20, nullable: true })
  actorRole?: string | null;

  /** Acción en formato `area.verbo`, por ejemplo `sale.create` o `auth.login_failed`. */
  @Index('idx_audit_logs_action')
  @Column('varchar', { length: 60 })
  action!: string;

  @Column('varchar', { length: 40, nullable: true })
  entityType?: string | null;

  @Column('varchar', { length: 64, nullable: true })
  entityId?: string | null;

  /** Datos de contexto (importes, ids relacionados). Nunca contraseñas ni tokens. */
  @Column('jsonb', { nullable: true })
  details?: Record<string, unknown> | null;

  @Column('varchar', { length: 64, nullable: true })
  ip?: string | null;
}
