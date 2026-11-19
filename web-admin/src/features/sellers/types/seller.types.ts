export interface SellerCommission {
  type: 'SALES' | 'COLLECTION';
  percentage: number;
  netSales: number;
  creditNotesNet: number;
  netCollected: number;
  /** Monto sobre el que se aplica el porcentaje. */
  base: number;
  /** Comisión en pesos. */
  amount: number;
  /** Plan escalonado asignado, si tiene. */
  plan: { id: string; name: string } | null;
  /** El plan se usó este período (el mes tiene meta); si no, rige el porcentaje plano. */
  planApplied: boolean;
}

export interface SellerPerson {
  firstName?: string;
  lastName?: string;
  documentNumber?: string;
}

export interface SellerUser {
  id: string;
  userName: string;
  mail: string;
  rol: 'ADMIN' | 'SELLER';
  person?: SellerPerson;
}

export interface CommissionHistoryItem {
  date: string;
  oldCommissionType?: 'SALES' | 'COLLECTION';
  newCommissionType?: 'SALES' | 'COLLECTION';
  oldCommission: number;
  newCommission: number;
  /** Motivo y autor del cambio; ausentes en cambios migrados del historial anterior. */
  reason?: string | null;
  changedByName?: string | null;
  /** Solo cuando cambió el plan; null = sin plan. */
  oldPlanName?: string | null;
  newPlanName?: string | null;
}

export interface Seller {
  id: string;
  user: SellerUser;
  commissionType: 'SALES' | 'COLLECTION';
  commissionPercentage: number;
  commissionPlanId?: string | null;
  commissionHistory?: CommissionHistoryItem[];
  monthlyVentas?: number;
  monthlyCollected?: number;
  monthlySalesCount?: number;
  /** Comisión del mes calculada por el backend (única fuente de verdad). */
  commission?: SellerCommission;
  createdAt: string;
  updatedAt: string;
}

export interface UpdateSellerCommissionDTO {
  commissionType?: 'SALES' | 'COLLECTION';
  commissionPercentage?: number;
  /** Plan escalonado: un id lo asigna, null lo quita y omitirlo no lo toca. */
  commissionPlanId?: string | null;
  /** Obligatorio: queda en el historial de cambios. */
  reason: string;
}