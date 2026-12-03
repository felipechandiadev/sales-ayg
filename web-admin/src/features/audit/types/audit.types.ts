export interface AuditLogEntry {
  id: string;
  createdAt: string;
  actorId: string | null;
  actorName: string | null;
  actorRole: string | null;
  action: string;
  entityType: string | null;
  entityId: string | null;
  details: Record<string, unknown> | null;
  ip: string | null;
}

export interface AuditPage {
  data: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
}

export interface AuditFilters {
  page?: string;
  limit?: string;
  action?: string;
  entityType?: string;
  from?: string;
  to?: string;
}

/** Nombre legible de cada acción registrada por el backend. */
export const AUDIT_ACTION_LABELS: Record<string, string> = {
  'auth.login': 'Inicio de sesión',
  'auth.login_failed': 'Inicio de sesión fallido',
  'auth.logout': 'Cierre de sesión',
  'auth.password_change': 'Cambio de contraseña',
  'auth.refresh_reuse': 'Token de sesión reutilizado',
  'sale_order.create': 'Nota de venta creada',
  'sale_order.convert': 'Nota convertida en venta',
  'sale.create': 'Venta creada',
  'payment.create': 'Cobro registrado',
  'payment.create_many': 'Cobros registrados',
  'transaction.void': 'Transacción anulada',
  'credit_note.create': 'Nota de crédito',
  'cash_settlement.create': 'Rendición de caja',
  'cash_settlement.confirm': 'Rendición confirmada',
  'cash_settlement.reject': 'Rendición rechazada',
  'commission_statement.generate': 'Liquidaciones generadas',
  'commission_statement.approve': 'Liquidación aprobada',
  'commission_statement.approve_all': 'Liquidaciones aprobadas',
  'commission_statement.pay': 'Liquidación pagada',
  'commission_statement.pay_all': 'Liquidaciones pagadas',
  'commission_statement.delete': 'Liquidación eliminada',
  'commission_plan.create': 'Plan de comisión creado',
  'commission_plan.update': 'Plan de comisión modificado',
  'commission_plan.delete': 'Plan de comisión eliminado',
  'seller.commission_change': 'Comisión del vendedor modificada',
  'seller.bank_accounts_change': 'Cuentas bancarias del vendedor',
  'user.create': 'Usuario creado',
  'user.update': 'Usuario modificado',
  'user.delete': 'Usuario eliminado',
};

export const auditActionLabel = (action: string): string => AUDIT_ACTION_LABELS[action] ?? action;
