/**
 * Reports Service
 * Handles all API calls for report data from backend
 */

import { resolveAccessToken } from '@/lib/api/access-token';
import { PUBLIC_API_URL } from '@/lib/api/config';
import type { DailySalesData, PendingPaymentsResponse, CashFlowResponse, SalespersonAnalyticsResponse, ReportFilters } from '../types/report.types';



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

    return response.json();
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

    return response.json();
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
