import { Injectable, Logger } from '@nestjs/common';
import { DataSource, SelectQueryBuilder } from 'typeorm';
import { AuditLog } from '../domain/audit-log.entity';

export const AUDIT_DEFAULT_LIMIT = 25;
export const AUDIT_MAX_LIMIT = 100;

/** Claves que nunca se guardan, aunque alguien las pida en `details`. */
const SECRET_KEYS = /pass|token|secret|authorization|cookie/i;

export interface AuditEntry {
  action: string;
  actorId?: string | null;
  actorName?: string | null;
  actorRole?: string | null;
  entityType?: string | null;
  entityId?: string | null;
  details?: Record<string, unknown> | null;
  ip?: string | null;
}

export interface AuditQuery {
  page?: number;
  limit?: number;
  actorId?: string;
  action?: string;
  entityType?: string;
  entityId?: string;
  from?: string;
  to?: string;
}

export function stripSecrets(details?: Record<string, unknown> | null): Record<string, unknown> | null {
  if (!details) return null;
  const clean = Object.fromEntries(Object.entries(details).filter(([key]) => !SECRET_KEYS.test(key)));
  return Object.keys(clean).length ? clean : null;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger('AuditService');

  constructor(private readonly dataSource: DataSource) {}

  /** Registra una acción. Un fallo al auditar se informa en el log pero nunca interrumpe la operación. */
  async record(entry: AuditEntry): Promise<void> {
    try {
      const repo = this.dataSource.getRepository(AuditLog);
      await repo.save(repo.create({ ...entry, details: stripSecrets(entry.details) }));
    } catch (error) {
      this.logger.error(`No se pudo registrar la auditoría de ${entry.action}: ${error instanceof Error ? error.message : error}`);
    }
  }

  private filtered(query: AuditQuery): SelectQueryBuilder<AuditLog> {
    const qb = this.dataSource.getRepository(AuditLog).createQueryBuilder('a');
    if (query.actorId) qb.andWhere('a.actorId = :actorId', { actorId: query.actorId });
    // Prefijo literal: se escapan % y _ para que `auth.login_failed` no se lea como comodín.
    if (query.action) qb.andWhere(`a.action LIKE :action ESCAPE '\\'`, { action: `${query.action.replace(/[\\%_]/g, (c) => `\\${c}`)}%` });
    if (query.entityType) qb.andWhere('a.entityType = :entityType', { entityType: query.entityType });
    if (query.entityId) qb.andWhere('a.entityId = :entityId', { entityId: query.entityId });
    if (query.from) qb.andWhere('a.createdAt >= :from', { from: query.from });
    if (query.to) qb.andWhere('a.createdAt <= :to', { to: query.to });
    return qb;
  }

  async list(query: AuditQuery) {
    const limit = Math.min(AUDIT_MAX_LIMIT, Math.max(1, query.limit || AUDIT_DEFAULT_LIMIT));
    const page = Math.max(1, query.page || 1);
    const qb = this.filtered(query);
    const total = await qb.getCount();
    const data = await qb
      .orderBy('a.createdAt', 'DESC')
      .addOrderBy('a.id', 'ASC')
      .offset((page - 1) * limit)
      .limit(limit)
      .getMany();
    return { data, total, page, limit };
  }
}
