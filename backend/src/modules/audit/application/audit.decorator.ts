import { SetMetadata, UseInterceptors, applyDecorators } from '@nestjs/common';
import { AuditInterceptor, AUDIT_KEY } from './audit.interceptor';

export interface AuditOptions {
  /** `area.verbo`, por ejemplo `sale.create`. */
  action: string;
  entityType?: string;
  /** Campos del cuerpo de la petición que se guardan como contexto (importes, ids). Nunca claves ni tokens. */
  fields?: string[];
}

/** Registra la acción en la auditoría cuando la ruta termina con éxito. */
export const Audit = (options: AuditOptions) => applyDecorators(SetMetadata(AUDIT_KEY, options), UseInterceptors(AuditInterceptor));
