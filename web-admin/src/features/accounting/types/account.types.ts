export interface Account {
  id: string;
  code: string;
  name: string;
  type: 'ASSET' | 'LIABILITY' | 'EQUITY' | 'REVENUE' | 'EXPENSE';
  normalBalance: 'DEBIT' | 'CREDIT';
  balance: number;
  createdAt: string;
  deletedAt?: string | null;
}

export const ACCOUNT_TYPE_LABELS: Record<Account['type'], string> = {
  ASSET: 'Activo',
  LIABILITY: 'Pasivo',
  EQUITY: 'Patrimonio',
  REVENUE: 'Ingresos',
  EXPENSE: 'Gastos',
};

export const ACCOUNT_TYPE_COLORS: Record<Account['type'], 'primary' | 'secondary' | 'success' | 'warning' | 'error'> = {
  ASSET: 'primary',
  LIABILITY: 'error',
  EQUITY: 'success',
  REVENUE: 'success',
  EXPENSE: 'warning',
};

export const NORMAL_BALANCE_LABELS: Record<Account['normalBalance'], string> = {
  DEBIT: 'Débito',
  CREDIT: 'Crédito',
};
