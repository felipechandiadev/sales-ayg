/**
 * useReportFilters Hook
 * Manages date range and filter state for reports
 */

'use client';

import { useState, useCallback, useMemo } from 'react';
import type { ReportFilters } from '../types/report.types';

/** Fecha local (calendario del navegador) como YYYY-MM-DD. toISOString usa UTC y cambia de día de noche en Chile. */
export function localISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Predefined date range options
 */
export enum DateRangePreset {
  TODAY = 'today',
  LAST_7_DAYS = 'last_7_days',
  LAST_30_DAYS = 'last_30_days',
  LAST_90_DAYS = 'last_90_days',
  THIS_MONTH = 'this_month',
  LAST_MONTH = 'last_month',
  CUSTOM = 'custom',
}

/**
 * Calculate date range from preset
 */
export const getDateRangeFromPreset = (
  preset: DateRangePreset,
): { startDate: string; endDate: string } => {
  const today = new Date();
  const endDate = localISODate(today);

  let startDate: string;

  switch (preset) {
    case DateRangePreset.TODAY:
      startDate = endDate;
      break;
    case DateRangePreset.LAST_7_DAYS:
      const date7 = new Date(today);
      date7.setDate(date7.getDate() - 7);
      startDate = localISODate(date7);
      break;
    case DateRangePreset.LAST_30_DAYS:
      const date30 = new Date(today);
      date30.setDate(date30.getDate() - 30);
      startDate = localISODate(date30);
      break;
    case DateRangePreset.LAST_90_DAYS:
      const date90 = new Date(today);
      date90.setDate(date90.getDate() - 90);
      startDate = localISODate(date90);
      break;
    case DateRangePreset.THIS_MONTH:
      const thisMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      startDate = localISODate(thisMonth);
      break;
    case DateRangePreset.LAST_MONTH:
      const lastMonth = new Date(today.getFullYear(), today.getMonth() - 1, 1);
      const lastMonthEnd = new Date(today.getFullYear(), today.getMonth(), 0);
      startDate = localISODate(lastMonth);
      return { startDate, endDate: localISODate(lastMonthEnd) };
    case DateRangePreset.CUSTOM:
    default:
      startDate = endDate;
  }

  return { startDate, endDate };
};

export interface UseReportFiltersReturn {
  filters: ReportFilters;
  setStartDate: (date: string) => void;
  setEndDate: (date: string) => void;
  setDatePreset: (preset: DateRangePreset) => void;
  setStatus: (status: string) => void;
  setSellerId: (id: string) => void;
  setProductCategory: (category: string) => void;
  resetFilters: () => void;
  currentPreset: DateRangePreset;
  daysSelected: number;
}

/**
 * Hook for managing report filters and date ranges
 */
export function useReportFilters(
  defaultPreset: DateRangePreset = DateRangePreset.LAST_30_DAYS,
): UseReportFiltersReturn {
  const defaultRange = getDateRangeFromPreset(defaultPreset);
  const [startDate, setStartDateState] = useState<string>(defaultRange.startDate);
  const [endDate, setEndDateState] = useState<string>(defaultRange.endDate);
  const [currentPreset, setCurrentPreset] = useState<DateRangePreset>(defaultPreset);
  const [status, setStatus] = useState<string>('all');
  const [sellerId, setSellerId] = useState<string>('');
  const [productCategory, setProductCategory] = useState<string>('');

  // Calculate days between dates
  const daysSelected = Math.ceil(
    (new Date(endDate).getTime() - new Date(startDate).getTime()) / (1000 * 60 * 60 * 24),
  );

  const setStartDate = useCallback((date: string) => {
    setStartDateState(date);
    setCurrentPreset(DateRangePreset.CUSTOM);
  }, []);

  const setEndDate = useCallback((date: string) => {
    setEndDateState(date);
    setCurrentPreset(DateRangePreset.CUSTOM);
  }, []);

  const setDatePreset = useCallback((preset: DateRangePreset) => {
    const range = getDateRangeFromPreset(preset);
    setStartDateState(range.startDate);
    setEndDateState(range.endDate);
    setCurrentPreset(preset);
  }, []);

  const resetFilters = useCallback(() => {
    const defaultRange = getDateRangeFromPreset(defaultPreset);
    setStartDateState(defaultRange.startDate);
    setEndDateState(defaultRange.endDate);
    setCurrentPreset(defaultPreset);
    setStatus('all');
    setSellerId('');
    setProductCategory('');
  }, [defaultPreset]);

  // Memoizado: los componentes usan `filters` como dependencia de useEffect; sin esto cada render
  // dispara otra petición y el render siguiente crea un objeto nuevo (bucle infinito).
  const filters: ReportFilters = useMemo(
    () => ({
      startDate,
      endDate,
      status: status !== 'all' ? status : undefined,
      sellerId: sellerId || undefined,
      productCategory: productCategory || undefined,
    }),
    [startDate, endDate, status, sellerId, productCategory],
  );

  return {
    filters,
    setStartDate,
    setEndDate,
    setDatePreset,
    setStatus,
    setSellerId,
    setProductCategory,
    resetFilters,
    currentPreset,
    daysSelected,
  };
}
