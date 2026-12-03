/**
 * SalesSummary Report Component
 * Displays daily sales data with LineChart and summary statistics
 */

'use client';

'use client';

import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card } from '@felipechandiadev/ui';
import { Button } from '@felipechandiadev/ui';
import { Alert } from '@felipechandiadev/ui';
import { reportsService } from '../services/reports.service';
import { useReportFilters, DateRangePreset } from '../hooks/useReportFilters';
import {
  transformSalesChartData,
  formatCurrency,
  formatChartDate,
  downloadCSV,
  generateCSVContent,
  formatDateSpanish,
} from '../utils/reportHelpers';
import type { DailySalesData, ChartDataPoint } from '../types/report.types';

export function SalesSummary() {
  const [data, setData] = useState<DailySalesData[]>([]);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { filters, setDatePreset, setStartDate, setEndDate, currentPreset, daysSelected } =
    useReportFilters(DateRangePreset.LAST_30_DAYS);

  // Fetch sales data
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const salesData = await reportsService.getSalesSummary(filters);
        setData(salesData);
        setChartData(transformSalesChartData(salesData));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading sales data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [filters]);

  // Calculate summary statistics
  const totalSales = data.reduce((sum, d) => sum + d.totalSales, 0);
  const totalCount = data.reduce((sum, d) => sum + d.salesCount, 0);
  const avgDailySales = totalCount > 0 ? totalSales / daysSelected : 0;
  const maxDay = data.reduce((max, d) => (d.totalSales > max.totalSales ? d : max), data[0]);

  const handleExportCSV = () => {
    const csv = generateCSVContent(
      data,
      ['Fecha', 'Total Ventas', 'Cantidad', 'Promedio'],
      (item) => [
        formatDateSpanish(item.date),
        item.totalSales.toString(),
        item.salesCount.toString(),
        item.averageSaleValue.toString(),
      ],
    );
    downloadCSV(`ventas-${filters.startDate}-${filters.endDate}.csv`, csv);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Resumen de Ventas</h1>
        <p className="text-neutral-600">
          Análisis de ventas diarias desde {formatDateSpanish(filters.startDate)} hasta{' '}
          {formatDateSpanish(filters.endDate)}
        </p>
      </div>

      {/* Filter Controls */}
      <Card className="p-6 bg-white border border-neutral-200">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-neutral-700 mb-2">Rango de fechas</label>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={filters.startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="w-full min-w-0 px-2 sm:px-3 py-2 border border-neutral-300 rounded-lg text-xs sm:text-sm"
              />
              <input
                type="date"
                value={filters.endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="w-full min-w-0 px-2 sm:px-3 py-2 border border-neutral-300 rounded-lg text-xs sm:text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <Button
              onClick={() => setDatePreset(DateRangePreset.LAST_7_DAYS)}
              variant={currentPreset === DateRangePreset.LAST_7_DAYS ? 'primary' : 'outlined'}
              size="sm"
            >
              7 días
            </Button>
            <Button
              onClick={() => setDatePreset(DateRangePreset.LAST_30_DAYS)}
              variant={currentPreset === DateRangePreset.LAST_30_DAYS ? 'primary' : 'outlined'}
              size="sm"
            >
              30 días
            </Button>
          </div>

          <div className="flex items-end">
            <Button onClick={handleExportCSV} variant="outlined" size="sm" className="w-full">
              <Download size={16} className="mr-2 inline" aria-hidden /> Exportar CSV
            </Button>
          </div>
        </div>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="p-4 bg-gradient-to-br from-blue-50 to-blue-100 border-0">
          <div className="text-sm font-medium text-neutral-600">Total Ventas</div>
          <div className="text-2xl font-bold text-blue-900 mt-2">{formatCurrency(totalSales)}</div>
          <div className="text-xs text-neutral-600 mt-1">{totalCount} transacciones</div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-green-50 to-green-100 border-0">
          <div className="text-sm font-medium text-neutral-600">Promedio Diario</div>
          <div className="text-2xl font-bold text-green-900 mt-2">{formatCurrency(avgDailySales)}</div>
          <div className="text-xs text-neutral-600 mt-1">sobre {daysSelected} días</div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 border-0">
          <div className="text-sm font-medium text-neutral-600">Promedio por Venta</div>
          <div className="text-2xl font-bold text-purple-900 mt-2">
            {formatCurrency(totalCount > 0 ? totalSales / totalCount : 0)}
          </div>
          <div className="text-xs text-neutral-600 mt-1">ticket promedio</div>
        </Card>

        <Card className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 border-0">
          <div className="text-sm font-medium text-neutral-600">Mejor Día</div>
          <div className="text-2xl font-bold text-orange-900 mt-2">{formatCurrency(maxDay?.totalSales || 0)}</div>
          <div className="text-xs text-neutral-600 mt-1">{formatChartDate(maxDay?.date || '')}</div>
        </Card>
      </div>

      {error && (
        <Alert variant="error">
          <div><strong>Error:</strong> {error}</div>
        </Alert>
      )}

      {/* Loading State */}
      {isLoading && (
        <Card className="p-12 text-center">
          <div className="inline-block animate-spin">⏳</div>
          <p className="text-neutral-600 mt-4">Cargando datos de ventas...</p>
        </Card>
      )}

      {/* Chart */}
      {!isLoading && chartData.length > 0 && (
        <Card className="p-6 bg-white border border-neutral-200">
          <h2 className="text-lg font-semibold text-neutral-900 mb-4">Ventas Diarias</h2>
          <ResponsiveContainer width="100%" height={400}>
            <LineChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#6b7280', fontSize: 12 }}
                tickLine={{ stroke: '#e5e5e5' }}
              />
              <YAxis
                tick={{ fill: '#6b7280', fontSize: 12 }}
                tickLine={{ stroke: '#e5e5e5' }}
                tickFormatter={(value) => formatCurrency(value)}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#fff',
                  border: '1px solid #e5e5e5',
                  borderRadius: '8px',
                }}
                  formatter={(value: unknown) => value ? formatCurrency(Number(value)) : ''}
              />
              <Legend />
              <Line
                type="monotone"
                dataKey="ventas"
                stroke="#3b82f6"
                strokeWidth={2}
                dot={false}
                name="Ventas"
              />
              <Line
                type="monotone"
                dataKey="promedio"
                stroke="#10b981"
                strokeWidth={2}
                strokeDasharray="6 4"
                dot={false}
                name="Ticket promedio"
              />
            </LineChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && chartData.length === 0 && (
        <Card className="p-12 text-center bg-neutral-50">
          <div className="text-3xl mb-2">📊</div>
          <p className="text-neutral-600">No hay datos de ventas para el período seleccionado</p>
        </Card>
      )}
    </div>
  );
}
