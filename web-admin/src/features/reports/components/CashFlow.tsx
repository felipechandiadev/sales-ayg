/**
 * CashFlow Report Component
 * Financial dashboard with KPIs (ingresos, egresos, neto)
 */

'use client';

'use client';

import React, { useState, useEffect } from 'react';
import { BarChart3, LineChart as LineChartIcon } from 'lucide-react';
import { BarChart, Bar, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card } from '@felipechandiadev/ui';
import { Button } from '@felipechandiadev/ui';
import { Alert } from '@felipechandiadev/ui';
import { reportsService } from '../services/reports.service';
import { useReportFilters, DateRangePreset } from '../hooks/useReportFilters';
import { transformCashFlowChartData, formatCurrency, formatDateSpanish } from '../utils/reportHelpers';
import type { CashFlowResponse, ChartDataPoint } from '../types/report.types';

export function CashFlow() {
  const [response, setResponse] = useState<CashFlowResponse | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [chartType, setChartType] = useState<'bar' | 'line'>('bar');

  const { filters, setDatePreset, currentPreset } = useReportFilters(DateRangePreset.LAST_30_DAYS);

  // Fetch cash flow data
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await reportsService.getCashFlow(filters);
        setResponse(data);
        setChartData(transformCashFlowChartData(data.data));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading cash flow data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [filters]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Flujo de Caja</h1>
        <p className="text-neutral-600">
          Análisis de ingresos, egresos y balance desde {formatDateSpanish(filters.startDate)} hasta{' '}
          {formatDateSpanish(filters.endDate)}
        </p>
      </div>

      {/* Filter Controls */}
      <Card className="p-4 bg-white border border-neutral-200">
        <div className="flex gap-2">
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
          <Button
            onClick={() => setDatePreset(DateRangePreset.LAST_90_DAYS)}
            variant={currentPreset === DateRangePreset.LAST_90_DAYS ? 'primary' : 'outlined'}
            size="sm"
          >
            90 días
          </Button>

          <div className="ml-auto flex gap-2">
            <Button
              onClick={() => setChartType('bar')}
              variant={chartType === 'bar' ? 'primary' : 'outlined'}
              size="sm"
            >
              <BarChart3 size={16} className="mr-1 inline" aria-hidden /> Barras
            </Button>
            <Button
              onClick={() => setChartType('line')}
              variant={chartType === 'line' ? 'primary' : 'outlined'}
              size="sm"
            >
              <LineChartIcon size={16} className="mr-1 inline" aria-hidden /> Líneas
            </Button>
          </div>
        </div>
      </Card>

      {/* Summary Cards */}
      {response && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 bg-gradient-to-br from-green-50 to-green-100 border-0">
            <div className="text-sm font-medium text-neutral-600">Total Ingresos</div>
            <div className="text-2xl font-bold text-green-900 mt-2">
              {formatCurrency(response.summary.totalIngresos)}
            </div>
            <div className="text-xs text-neutral-600 mt-1">sobre el período</div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-red-50 to-red-100 border-0">
            <div className="text-sm font-medium text-neutral-600">Total Egresos</div>
            <div className="text-2xl font-bold text-red-900 mt-2">
              {formatCurrency(response.summary.totalEgresos)}
            </div>
            <div className="text-xs text-neutral-600 mt-1">sobre el período</div>
          </Card>

          <Card className={`p-4 border-0 ${response.summary.totalNeto >= 0 ? 'bg-gradient-to-br from-blue-50 to-blue-100' : 'bg-gradient-to-br from-red-50 to-red-100'}`}>
            <div className="text-sm font-medium text-neutral-600">Neto (I - E)</div>
            <div className={`text-2xl font-bold mt-2 ${response.summary.totalNeto >= 0 ? 'text-blue-900' : 'text-red-900'}`}>
              {formatCurrency(response.summary.totalNeto)}
            </div>
            <div className="text-xs text-neutral-600 mt-1">balance período</div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-purple-50 to-purple-100 border-0">
            <div className="text-sm font-medium text-neutral-600">Promedio Diario Neto</div>
            <div className="text-2xl font-bold text-purple-900 mt-2">{formatCurrency(response.summary.avgDaily)}</div>
            <div className="text-xs text-neutral-600 mt-1">por día</div>
          </Card>
        </div>
      )}

      {error && (
        <Alert variant="error">
          <div><strong>Error:</strong> {error}</div>
        </Alert>
      )}

      {/* Loading State */}
      {isLoading && (
        <Card className="p-12 text-center">
          <div className="inline-block animate-spin">⏳</div>
          <p className="text-neutral-600 mt-4">Cargando flujo de caja...</p>
        </Card>
      )}

      {/* Chart */}
      {!isLoading && chartData.length > 0 && (
        <Card className="p-6 bg-white border border-neutral-200">
          <h2 className="text-lg font-semibold text-neutral-900 mb-4">Ingresos vs Egresos</h2>
          <ResponsiveContainer width="100%" height={400}>
            {chartType === 'bar' ? (
              <BarChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
                <XAxis
                  dataKey="name"
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                  tickLine={{ stroke: '#e5e5e5' }}
                />
                <YAxis
                  tick={{ fill: '#6b7280', fontSize: 12 }}
                  tickLine={{ stroke: '#e5e5e5' }}
                  allowDecimals={false}
                  domain={[(min: number) => Math.min(min, 0), (max: number) => Math.max(max, 10000)]}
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
                <Bar dataKey="ingresos" fill="#10b981" name="Ingresos" />
                <Bar dataKey="egresos" fill="#ef4444" name="Egresos" />
              </BarChart>
            ) : (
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
                  allowDecimals={false}
                  domain={[(min: number) => Math.min(min, 0), (max: number) => Math.max(max, 10000)]}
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
                  dataKey="ingresos"
                  stroke="#10b981"
                  strokeWidth={2}
                  dot={false}
                  name="Ingresos"
                />
                <Line
                  type="monotone"
                  dataKey="egresos"
                  stroke="#ef4444"
                  strokeWidth={2}
                  dot={false}
                  name="Egresos"
                />
                <Line
                  type="monotone"
                  dataKey="neto"
                  stroke="#3b82f6"
                  strokeWidth={2}
                  dot={false}
                  name="Neto"
                />
              </LineChart>
            )}
          </ResponsiveContainer>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && chartData.length === 0 && (
        <Card className="p-12 text-center bg-neutral-50">
          <div className="text-3xl mb-2">💰</div>
          <p className="text-neutral-600">No hay datos de flujo de caja para el período seleccionado</p>
        </Card>
      )}
    </div>
  );
}
