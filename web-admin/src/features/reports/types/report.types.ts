/**
 * Report Types and Interfaces
 * Defines all data structures for sales, payments, cash flow, and analytics reports
 */

/**
 * Daily sales data point for charts
 */
export interface DailySalesData {
  date: string; // YYYY-MM-DD
  totalSales: number;
  salesCount: number;
  averageSaleValue: number;
  topProduct?: string;
  topProductQuantity?: number;
}

/**
 * Monthly sales summary
 */
export interface MonthlySalesData {
  month: string; // YYYY-MM
  totalSales: number;
  salesCount: number;
  growth?: number; // percentage change from previous month
}

/**
 * Pending payment record
 */
export interface PendingPayment {
  customerId: string;
  customerName: string;
  totalPending: number;
  paymentCount: number;
  oldestDaysOverdue: number; // days since first overdue payment
  lastTransactionDate: string; // ISO date
  status: 'current' | 'overdue_1_30' | 'overdue_30_60' | 'overdue_60_plus';
}

/**
 * Payments summary response
 */
export interface PendingPaymentsResponse {
  data: PendingPayment[];
  summary: {
    totalPending: number;
    totalRecords: number;
    byStatus: {
      current: number;
      overdue_1_30: number;
      overdue_30_60: number;
      overdue_60_plus: number;
    };
  };
}

/**
 * Cash flow KPI record
 */
export interface CashFlowKPI {
  period: string; // YYYY-MM-DD
  ingresos: number; // total income
  egresos: number; // total expenses
  neto: number; // net = ingresos - egresos
  balance: number; // accumulated balance
  transactionCount: number;
}

/**
 * Cash flow summary
 */
export interface CashFlowResponse {
  data: CashFlowKPI[];
  summary: {
    totalIngresos: number;
    totalEgresos: number;
    totalNeto: number;
    avgDaily: number;
    periodDays: number;
  };
}

/**
 * Salesperson performance data
 */
export interface SalespersonAnalytics {
  sellerId: string;
  sellerName: string;
  totalSales: number;
  salesCount: number;
  averageSaleValue: number;
  ranking: number; // 1st, 2nd, 3rd, etc
  /** Variación frente al período anterior; null si no hubo ventas en él (no hay base de comparación). */
  growthPercent: number | null;
  commissionEarned?: number;
  topProductCategory?: string;
}

/**
 * Salesperson analytics response
 */
export interface SalespersonAnalyticsResponse {
  data: SalespersonAnalytics[];
  summary: {
    totalSellers: number;
    topSeller: SalespersonAnalytics;
    period: string;
    /** Período contra el que se calcula el crecimiento, "YYYY-MM-DD a YYYY-MM-DD". */
    previousPeriod?: string;
  };
}

/**
 * Report filter parameters
 */
export interface ReportFilters {
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  status?: string; // For payments: 'all' | 'overdue' | 'current'
  sellerId?: string; // For analytics filtering
  productCategory?: string; // For category-specific reports
}

/**
 * Chart data point format for Recharts
 */
export interface ChartDataPoint {
  name: string;
  [key: string]: string | number;
}

/**
 * Export options for reports
 */
export interface ExportOptions {
  format: 'csv' | 'pdf' | 'json';
  includeCharts: boolean;
  dateRange: {
    startDate: string;
    endDate: string;
  };
}
