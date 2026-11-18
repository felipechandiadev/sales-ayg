/**
 * Reports Service
 * Handles all API calls for report data from backend
 */

import { resolveAccessToken } from '@/lib/api/access-token';
import { PUBLIC_API_URL } from '@/lib/api/config';
import { eachDateKey } from '../utils/reportHelpers';
import type { DailySalesData, PendingPayment, PendingPaymentsResponse, CashFlowResponse, SalespersonAnalyticsResponse, ReportFilters } from '../types/report.types';

const MS_PER_DAY = 24 * 60 * 60 * 1000;

/** Backend rows may come as a bare array or wrapped in `{ data }`. */
const unwrapRows = <T,>(payload: unknown): T[] => {
  if (Array.isArray(payload)) return payload as T[];
  const data = (payload as { data?: unknown } | null)?.data;
  return Array.isArray(data) ? (data as T[]) : [];
};

/** Normalizes a backend date (YYYY-MM-DD or ISO timestamp) to local YYYY-MM-DD. */
const toDateKey = (value: unknown): string => {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value as string);
  if (Number.isNaN(date.getTime())) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
};

interface SalesSummaryRow {
  date: string;
  total: number | string;
  count?: number | string;
}

/**
 * Backend returns `{ date, total, count }` only for days with sales and ignores `to`.
 * The chart needs every day of the range, so days without sales are filled with zeros;
 * otherwise the line would join the surrounding points and invent sales.
 */
const mapSalesSummary = (payload: unknown, filters: ReportFilters): DailySalesData[] => {
  const byDate = new Map<string, DailySalesData>();
  for (const row of unwrapRows<SalesSummaryRow>(payload)) {
    const date = toDateKey(row.date);
    if (!date) continue;
    const totalSales = Number(row.total) || 0;
    const salesCount = Number(row.count) || 0;
    byDate.set(date, {
      date,
      totalSales,
      salesCount,
      averageSaleValue: salesCount > 0 ? totalSales / salesCount : 0,
    });
  }

  const days = eachDateKey(filters.startDate, filters.endDate);
  if (days.length === 0) {
    // Unusable range: show what the backend returned, as before
    return [...byDate.values()]
      .filter((row) => !filters.endDate || row.date <= filters.endDate)
      .sort((a, b) => a.date.localeCompare(b.date));
  }

  return days.map(
    (date) => byDate.get(date) ?? { date, totalSales: 0, salesCount: 0, averageSaleValue: 0 },
  );
};

interface PendingCommitmentRow {
  customerId: string;
  customerName: string;
  totalPending: number | string;
  nextDue?: string;
}

const overdueStatus = (daysOverdue: number): PendingPayment['status'] => {
  if (daysOverdue <= 0) return 'current';
  if (daysOverdue <= 30) return 'overdue_1_30';
  if (daysOverdue <= 60) return 'overdue_30_60';
  return 'overdue_60_plus';
};

/** Backend returns one row per pending commitment; the report shows one per customer. */
const mapPendingPayments = (payload: unknown): PendingPaymentsResponse => {
  const today = toDateKey(new Date().toISOString());
  const byCustomer = new Map<string, { row: PendingPayment; oldestDue: string }>();

  for (const item of unwrapRows<PendingCommitmentRow>(payload)) {
    const key = item.customerId || item.customerName;
    const due = item.nextDue ? toDateKey(item.nextDue) : '';
    const entry = byCustomer.get(key) ?? {
      row: {
        customerId: item.customerId,
        customerName: item.customerName,
        totalPending: 0,
        paymentCount: 0,
        oldestDaysOverdue: 0,
        lastTransactionDate: '',
        status: 'current' as const,
      },
      oldestDue: '',
    };
    entry.row.totalPending += Number(item.totalPending) || 0;
    entry.row.paymentCount += 1;
    if (due && (!entry.oldestDue || due < entry.oldestDue)) entry.oldestDue = due;
    if (due > entry.row.lastTransactionDate) entry.row.lastTransactionDate = due;
    byCustomer.set(key, entry);
  }

  const data = [...byCustomer.values()].map(({ row, oldestDue }) => {
    const daysOverdue = oldestDue
      ? Math.max(0, Math.round((Date.parse(today) - Date.parse(oldestDue)) / MS_PER_DAY))
      : 0;
    return { ...row, oldestDaysOverdue: daysOverdue, status: overdueStatus(daysOverdue) };
  });
  data.sort((a, b) => b.totalPending - a.totalPending);

  const byStatus = { current: 0, overdue_1_30: 0, overdue_30_60: 0, overdue_60_plus: 0 };
  for (const row of data) byStatus[row.status] += 1;

  return {
    data,
    summary: {
      totalPending: data.reduce((sum, row) => sum + row.totalPending, 0),
      totalRecords: data.length,
      byStatus,
    },
  };
};



/**
 * Format date for API query params
 */
const formatDateParam = (date: string): string => {
  return date; // API expects YYYY-MM-DD format
};

export const reportsService = {
  /**
   * Get daily sales data for a date range
   * Used for Sales Summary chart
   */
  async getSalesSummary(filters: ReportFilters): Promise<DailySalesData[]> {
    const params = new URLSearchParams({
      from: formatDateParam(filters.startDate),
      to: formatDateParam(filters.endDate),
    });

    const response = await fetch(`${PUBLIC_API_URL}/transactions/sales-summary?${params}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${(await resolveAccessToken()) ?? ''}`,
      },
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Failed to fetch sales summary: ${response.status}`);
    }

    return mapSalesSummary(await response.json(), filters);
  },

  /**
   * Get pending payments summary
   * Returns customers with outstanding balances
   */
  async getPendingPayments(filters?: ReportFilters): Promise<PendingPaymentsResponse> {
    const params = new URLSearchParams();
    
    if (filters) {
      const today = new Date().toISOString().split('T')[0];
      params.append('from', formatDateParam(filters.startDate || '2024-01-01'));
      params.append('to', formatDateParam(filters.endDate || today));
    }

    const response = await fetch(`${PUBLIC_API_URL}/transactions/pending-payments-summary?${params}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${(await resolveAccessToken()) ?? ''}`,
      },
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Failed to fetch pending payments: ${response.status}`);
    }

    return mapPendingPayments(await response.json());
  },

  /**
   * Get cash flow data (ingresos, egresos, neto) by day
   * Used to display financial health dashboard
   */
  async getCashFlow(filters: ReportFilters): Promise<CashFlowResponse> {
    const params = new URLSearchParams({
      from: formatDateParam(filters.startDate),
      to: formatDateParam(filters.endDate),
    });

    const response = await fetch(`${PUBLIC_API_URL}/transactions/cash-flow?${params}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${(await resolveAccessToken()) ?? ''}`,
      },
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Failed to fetch cash flow: ${response.status}`);
    }

    return response.json();
  },

  /**
   * Get salesperson analytics and rankings
   * Shows performance metrics per seller
   */
  async getSalespersonAnalytics(filters: ReportFilters): Promise<SalespersonAnalyticsResponse> {
    const params = new URLSearchParams({
      from: formatDateParam(filters.startDate),
      to: formatDateParam(filters.endDate),
    });
    if (filters.sellerId) params.append('sellerId', filters.sellerId);

    const response = await fetch(`${PUBLIC_API_URL}/analytics/salesperson?${params}`, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${(await resolveAccessToken()) ?? ''}`,
      },
      credentials: 'include',
    });

    if (!response.ok) {
      const error = await response.json().catch(() => ({}));
      throw new Error(error.message || `Failed to fetch salesperson analytics: ${response.status}`);
    }

    return response.json();
  },

  /**
   * Export report data as CSV
   */
  async exportReportCSV(
    reportType: 'sales' | 'payments' | 'cashflow' | 'analytics',
    filters: ReportFilters,
  ): Promise<Blob> {
    const params = new URLSearchParams({
      from: formatDateParam(filters.startDate),
      to: formatDateParam(filters.endDate),
      format: 'csv',
    });

    const response = await fetch(
      `${PUBLIC_API_URL}/reports/export/${reportType}?${params}`,
      {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${(await resolveAccessToken()) ?? ''}`,
        },
        credentials: 'include',
      },
    );

    if (!response.ok) {
      throw new Error(`Failed to export report: ${response.status}`);
    }

    return response.blob();
  },
};
