/**
 * Report Helper Functions
 * Utilities for formatting, calculations, and transformations
 */

import type { ChartDataPoint, DailySalesData, CashFlowKPI, SalespersonAnalytics } from '../types/report.types';

/**
 * Format currency to locale string (Spanish)
 */
export const formatCurrency = (value: number): string => {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
};

/**
 * Format percentage
 */
export const formatPercentage = (value: number, decimals: number = 1): string => {
  return `${(value).toFixed(decimals)}%`;
};

/**
 * Format large numbers with abbreviations (1M, 1K, etc)
 */
export const formatCompactNumber = (value: number): string => {
  if (value >= 1000000) {
    return (value / 1000000).toFixed(1) + 'M';
  }
  if (value >= 1000) {
    return (value / 1000).toFixed(1) + 'K';
  }
  return value.toString();
};

/**
 * Fecha de reporte. Un YYYY-MM-DD se lee como día local: new Date('2026-11-01') es medianoche UTC
 * y en Chile cae el 31 de octubre.
 */
const toReportDate = (dateString: string): Date => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateString);
  return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : new Date(dateString);
};

/**
 * Format date in Spanish locale (e.g., "25 de Marzo de 2026")
 */
export const formatDateSpanish = (dateString: string): string => {
  const date = toReportDate(dateString);
  if (Number.isNaN(date.getTime())) return dateString ?? '';
  return new Intl.DateTimeFormat('es-ES', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  }).format(date);
};

/**
 * Format date for display in chart (e.g., "25 Mar" or "Mar 25")
 */
export const formatChartDate = (dateString: string): string => {
  const date = toReportDate(dateString);
  if (Number.isNaN(date.getTime())) return dateString ?? '';
  return new Intl.DateTimeFormat('es-ES', {
    month: 'short',
    day: 'numeric',
  }).format(date);
};

/**
 * Transform daily sales data for Recharts
 */
export const transformSalesChartData = (data: DailySalesData[]): ChartDataPoint[] => {
  return data.map((item) => ({
    name: formatChartDate(item.date),
    fullDate: item.date,
    ventas: item.totalSales,
    cantidad: item.salesCount,
    promedio: item.averageSaleValue,
  }));
};

/**
 * Transform cash flow data for stacked bar chart
 */
export const transformCashFlowChartData = (data: CashFlowKPI[]): ChartDataPoint[] => {
  return data.map((item) => ({
    name: formatChartDate(item.period),
    fullDate: item.period,
    ingresos: item.ingresos,
    egresos: item.egresos,
    neto: item.neto,
    balance: item.balance,
  }));
};

/**
 * Transform salesperson analytics for bar chart
 */
export const transformSalespersonChartData = (
  data: SalespersonAnalytics[],
): ChartDataPoint[] => {
  return data.map((item) => ({
    name: item.sellerName,
    sellerId: item.sellerId,
    ventas: item.totalSales,
    cantidad: item.salesCount,
    promedio: item.averageSaleValue,
    ranking: item.ranking,
  }));
};

/**
 * Calculate growth percentage
 */
export const calculateGrowth = (current: number, previous: number): number => {
  if (previous === 0) return current === 0 ? 0 : 100;
  return ((current - previous) / previous) * 100;
};

/**
 * Get color for positive/negative values
 */
export const getValueColor = (value: number): 'text-green-600' | 'text-red-600' | 'text-neutral-600' => {
  if (value > 0) return 'text-green-600';
  if (value < 0) return 'text-red-600';
  return 'text-neutral-600';
};

/**
 * Get background color for growth indicator
 */
export const getGrowthBgColor = (value: number): string => {
  if (value > 0) return 'bg-green-50';
  if (value < 0) return 'bg-red-50';
  return 'bg-neutral-50';
};

/**
 * Format growth text with arrow. null means there was nothing to compare against
 * (no sales in the previous period), which is not the same as 0% or 100%.
 */
export const formatGrowthText = (value: number | null): string => {
  if (value === null) return 'Nuevo';
  const symbol = value > 0 ? '↑' : value < 0 ? '↓' : '→';
  return `${symbol} ${formatPercentage(Math.abs(value))}`;
};

/** Badge classes for a growth value: green up, red down, neutral for flat or no baseline. */
export const getGrowthBadgeColor = (value: number | null): string => {
  if (value === null || value === 0) return 'bg-neutral-50 text-neutral-600 border-neutral-200';
  return value > 0 ? 'bg-green-50 text-green-700 border-green-200' : 'bg-red-50 text-red-700 border-red-200';
};

/**
 * Group data by status or category
 */
export const groupByStatus = <T extends Record<string, any>>(
  data: T[],
  statusKey: keyof T,
): Record<string, T[]> => {
  return data.reduce(
    (acc, item) => {
      const status = String(item[statusKey]);
      if (!acc[status]) {
        acc[status] = [];
      }
      acc[status].push(item);
      return acc;
    },
    {} as Record<string, T[]>,
  );
};

/** Separator for Excel with Spanish/Chilean regional settings (decimal comma). */
export const CSV_SEPARATOR = ';';

const PLAIN_NUMBER = /^-?\d+(?:[.,]\d+)?$/;
const FORMULA_START = /^[=+\-@\t\r]/;

/**
 * One CSV cell: always quoted, quotes doubled. Text that a spreadsheet would run as a formula
 * (starts with = + - @) is prefixed with an apostrophe; plain negative numbers are left alone.
 */
export const escapeCsvCell = (value: unknown): string => {
  let text = value === null || value === undefined ? '' : String(value);
  if (FORMULA_START.test(text) && !PLAIN_NUMBER.test(text)) {
    text = `'${text}`;
  }
  return `"${text.replace(/"/g, '""')}"`;
};

/**
 * Generate CSV content from data. Cells are quoted and escaped, so names with commas,
 * quotes or line breaks keep their column.
 */
export const generateCSVContent = <T extends Record<string, any>>(
  data: T[],
  headers: string[],
  rows: (item: T) => unknown[],
): string => {
  const toLine = (cells: unknown[]) => cells.map(escapeCsvCell).join(CSV_SEPARATOR);
  return [toLine(headers), ...data.map((item) => toLine(rows(item)))].join('\r\n');
};

/**
 * Download CSV file (works in browser). The UTF-8 BOM makes Excel read accents correctly.
 */
export const downloadCSV = (filename: string, content: string): void => {
  if (typeof window === 'undefined') return;

  const blob = new Blob(['\uFEFF', content], { type: 'text/csv;charset=utf-8' });
  const url = window.URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.URL.revokeObjectURL(url);
};

/**
 * Get status label in Spanish
 */
export const getStatusLabel = (
  status: 'all' | 'current' | 'overdue_1_30' | 'overdue_30_60' | 'overdue_60_plus',
): string => {
  const labels: Record<string, string> = {
    all: 'Todos',
    current: 'Al día',
    overdue_1_30: 'Vencido 1-30 días',
    overdue_30_60: 'Vencido 30-60 días',
    overdue_60_plus: 'Vencido +60 días',
  };
  return labels[status] || status;
};

/**
 * Get color for payment status
 */
export const getStatusColor = (
  status: 'current' | 'overdue_1_30' | 'overdue_30_60' | 'overdue_60_plus',
): string => {
  const colorMap: Record<string, string> = {
    current: 'bg-green-50 text-green-700 border-green-200',
    overdue_1_30: 'bg-yellow-50 text-yellow-700 border-yellow-200',
    overdue_30_60: 'bg-orange-50 text-orange-700 border-orange-200',
    overdue_60_plus: 'bg-red-50 text-red-700 border-red-200',
  };
  return colorMap[status] || 'bg-neutral-50';
};

/**
 * Every calendar day between two YYYY-MM-DD dates, both included.
 * Works on UTC dates so daylight-saving changes never skip or repeat a day.
 * Returns [] for an invalid or reversed range, and is capped to avoid runaway ranges.
 */
export const eachDateKey = (startDate: string, endDate: string, maxDays = 400): string[] => {
  const start = Date.parse(`${startDate}T00:00:00Z`);
  const end = Date.parse(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start) || Number.isNaN(end) || end < start) return [];

  const days: string[] = [];
  for (let t = start; t <= end && days.length < maxDays; t += 24 * 60 * 60 * 1000) {
    days.push(new Date(t).toISOString().slice(0, 10));
  }
  return days;
};
