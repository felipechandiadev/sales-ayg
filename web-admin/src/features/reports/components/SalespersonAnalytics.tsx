/**
 * SalespersonAnalytics Report Component
 * Shows salesperson performance rankings with bar chart
 */

'use client';

'use client';

import React, { useState, useEffect } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import { Card } from '@felipechandiadev/ui';
import { Button } from '@felipechandiadev/ui';
import { Alert } from '@felipechandiadev/ui';
import { Badge } from '@felipechandiadev/ui';
import { reportsService } from '../services/reports.service';
import { useReportFilters, DateRangePreset } from '../hooks/useReportFilters';
import { transformSalespersonChartData, formatCurrency, formatGrowthText, getGrowthBadgeColor, formatDateSpanish } from '../utils/reportHelpers';
import type { SalespersonAnalyticsResponse, ChartDataPoint } from '../types/report.types';

export function SalespersonAnalytics() {
  const [response, setResponse] = useState<SalespersonAnalyticsResponse | null>(null);
  const [chartData, setChartData] = useState<ChartDataPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const { filters, setDatePreset, currentPreset } = useReportFilters(DateRangePreset.THIS_MONTH);

  // Fetch analytics data
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await reportsService.getSalespersonAnalytics(filters);
        setResponse(data);
        setChartData(transformSalespersonChartData(data.data));
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading analytics');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [filters]);

  const getRankingMedal = (ranking: number): string => {
    const medals: Record<number, string> = {
      1: '🥇',
      2: '🥈',
      3: '🥉',
    };
    return medals[ranking] || '#';
  };

  const previousPeriodLabel = response?.summary?.previousPeriod
    ? response.summary.previousPeriod
        .split(' a ')
        .map((day) => formatDateSpanish(day))
        .join(' al ')
    : null;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Análisis de Vendedores</h1>
        <p className="text-neutral-600">
          Ranking de desempeño de vendedores desde {formatDateSpanish(filters.startDate)} hasta{' '}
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
            onClick={() => setDatePreset(DateRangePreset.THIS_MONTH)}
            variant={currentPreset === DateRangePreset.THIS_MONTH ? 'primary' : 'outlined'}
            size="sm"
          >
            Este mes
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
        </div>
      </Card>

      {error && (
        <Alert variant="error">
          <div><strong>Error:</strong> {error}</div>
        </Alert>
      )}

      {/* Loading State */}
      {isLoading && (
        <Card className="p-12 text-center">
          <div className="inline-block animate-spin">⏳</div>
          <p className="text-neutral-600 mt-4">Cargando datos de vendedores...</p>
        </Card>
      )}

      {/* Chart */}
      {!isLoading && chartData.length > 0 && (
        <Card className="p-6 bg-white border border-neutral-200">
          <h2 className="text-lg font-semibold text-neutral-900 mb-4">Ventas por Vendedor</h2>
          <ResponsiveContainer width="100%" height={400}>
            <BarChart data={chartData} margin={{ top: 5, right: 30, left: 0, bottom: 5 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e5e5e5" />
              <XAxis
                dataKey="name"
                tick={{ fill: '#6b7280', fontSize: 11 }}
                tickLine={{ stroke: '#e5e5e5' }}
                angle={-45}
                textAnchor="end"
                height={80}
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
              <Bar dataKey="ventas" fill="#3b82f6" name="Ventas" />
            </BarChart>
          </ResponsiveContainer>
        </Card>
      )}

      {/* Top Seller Highlight */}
      {!isLoading && response?.summary.topSeller && (
        <Card className="p-6 bg-gradient-to-r from-yellow-50 to-orange-50 border-0">
          <div className="flex items-start gap-4">
            <div className="text-5xl">🏆</div>
            <div>
              <h3 className="text-lg font-semibold text-neutral-900">Mejor Vendedor</h3>
              <p className="text-2xl font-bold text-orange-900 mt-2">{response.summary.topSeller.sellerName}</p>
              <div className="grid grid-cols-3 gap-4 mt-4">
                <div>
                  <div className="text-sm text-neutral-600">Total Ventas</div>
                  <div className="font-semibold text-neutral-900">{formatCurrency(response.summary.topSeller.totalSales)}</div>
                </div>
                <div>
                  <div className="text-sm text-neutral-600">Transacciones</div>
                  <div className="font-semibold text-neutral-900">{response.summary.topSeller.salesCount}</div>
                </div>
                <div>
                  <div className="text-sm text-neutral-600">Ticket Promedio</div>
                  <div className="font-semibold text-neutral-900">
                    {formatCurrency(response.summary.topSeller.averageSaleValue)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Card>
      )}

      {/* Rankings Table */}
      {!isLoading && response?.data && response.data.length > 0 && (
        <Card className="overflow-hidden border border-neutral-200">
          {previousPeriodLabel && (
            <p className="px-6 pt-4 text-xs text-neutral-500">
              Crecimiento comparado con el período anterior de igual duración ({previousPeriodLabel}).
            </p>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-6 py-3 text-center font-semibold text-neutral-900 w-12">Ranking</th>
                  <th className="px-6 py-3 text-left font-semibold text-neutral-900">Vendedor</th>
                  <th className="px-6 py-3 text-right font-semibold text-neutral-900">Total Ventas</th>
                  <th className="px-6 py-3 text-center font-semibold text-neutral-900">Transacciones</th>
                  <th className="px-6 py-3 text-right font-semibold text-neutral-900">Ticket Promedio</th>
                  <th className="px-6 py-3 text-center font-semibold text-neutral-900">Crecimiento</th>
                </tr>
              </thead>
              <tbody>
                {response.data.map((seller, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-neutral-50'}>
                    <td className="px-6 py-4 text-center text-3xl font-bold">{getRankingMedal(seller.ranking)}</td>
                    <td className="px-6 py-4">
                      <div className="font-semibold text-neutral-900">{seller.sellerName}</div>
                      <div className="text-xs text-neutral-600">{seller.topProductCategory || 'General'}</div>
                    </td>
                    <td className="px-6 py-4 text-right font-semibold text-neutral-900">
                      {formatCurrency(seller.totalSales)}
                    </td>
                    <td className="px-6 py-4 text-center text-neutral-600">{seller.salesCount}</td>
                    <td className="px-6 py-4 text-right text-neutral-900">
                      {formatCurrency(seller.averageSaleValue)}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <span
                        title={seller.growthPercent === null ? 'Sin ventas en el período anterior para comparar' : undefined}
                      >
                        <Badge variant="error-outlined" className={getGrowthBadgeColor(seller.growthPercent)}>
                          {formatGrowthText(seller.growthPercent)}
                        </Badge>
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && (!response?.data || response.data.length === 0) && (
        <Card className="p-12 text-center bg-neutral-50">
          <div className="text-3xl mb-2">👥</div>
          <p className="text-neutral-600">No hay datos de vendedores para el período seleccionado</p>
        </Card>
      )}
    </div>
  );
}
