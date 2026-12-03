import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Observable } from 'rxjs';
import { mergeMap } from 'rxjs/operators';
import type { AuthenticatedRequest } from '@shared/types/authenticated-request';
import { AuditService } from './audit.service';
import type { AuditOptions } from './audit.decorator';

export const AUDIT_KEY = 'audit';

/** Id de la entidad afectada: lo que devuelve la ruta (`data.id` o `id`) o, si no, el `:id` de la URL. */
export function entityIdOf(result: unknown, params: Record<string, string | string[]> | undefined): string | null {
  const r = result as { data?: { id?: unknown }; id?: unknown } | null | undefined;
  const id = r?.data?.id ?? r?.id ?? params?.id ?? params?.saleOrderId;
  return id === undefined || id === null ? null : String(id);
}

@Injectable()
export class AuditInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly audit: AuditService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const options = this.reflector.get<AuditOptions | undefined>(AUDIT_KEY, context.getHandler());
    if (!options) return next.handle();
    const req = context.switchToHttp().getRequest<AuthenticatedRequest & { body?: Record<string, unknown> }>();

    return next.handle().pipe(
      // Se espera el registro antes de responder: si la respuesta llegó, la auditoría ya está escrita.
      mergeMap(async (result) => {
        const details: Record<string, unknown> = {};
        for (const field of options.fields ?? []) if (req.body?.[field] !== undefined) details[field] = req.body[field];
        await this.audit.record({
          action: options.action,
          actorId: req.user?.userId ?? null,
          actorName: req.user?.userName ?? null,
          actorRole: req.user?.role ?? null,
          entityType: options.entityType ?? null,
          entityId: entityIdOf(result, req.params),
          details,
          ip: req.ip ?? null,
        });
        return result;
      }),
    );
  }
}
