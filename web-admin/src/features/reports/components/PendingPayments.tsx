/**
 * PendingPayments Report Component
 * Table of customers with outstanding balances
 */

'use client';

'use client';

import React, { useState, useEffect } from 'react';
import { Download } from 'lucide-react';
import { Card } from '@felipechandiadev/ui';
import { Button } from '@felipechandiadev/ui';
import { Alert } from '@felipechandiadev/ui';
import { Badge } from '@felipechandiadev/ui';
import { reportsService } from '../services/reports.service';
import { useReportFilters, DateRangePreset } from '../hooks/useReportFilters';
import { formatCurrency, getStatusLabel, getStatusColor, generateCSVContent, downloadCSV } from '../utils/reportHelpers';
import type { PendingPaymentsResponse } from '../types/report.types';

export function PendingPayments() {
  const [response, setResponse] = useState<PendingPaymentsResponse | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');

  const { filters } = useReportFilters(DateRangePreset.LAST_90_DAYS);

  // Fetch pending payments data
  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      setError(null);
      try {
        const data = await reportsService.getPendingPayments(filters);
        setResponse(data);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Error loading pending payments');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [filters]);

  // Filter data based on status and search
  const filteredData = (response?.data || []).filter((payment) => {
    const matchesStatus = statusFilter === 'all' || payment.status === statusFilter;
    const matchesSearch = payment.customerName.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesStatus && matchesSearch;
  });

  const handleExportCSV = () => {
    const csv = generateCSVContent(
      filteredData,
      ['Cliente', 'Total Pendiente', 'Cantidad Pagos', 'Días Vencido', 'Estado'],
      (item) => [
        item.customerName,
        item.totalPending.toString(),
        item.paymentCount.toString(),
        item.oldestDaysOverdue.toString(),
        getStatusLabel(item.status),
      ],
    );
    downloadCSV(`pagos-pendientes-${filters.endDate}.csv`, csv);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Pagos pendientes por cliente</h1>
        <p className="text-neutral-600">
          Deuda de cada cliente según la antigüedad de su vencimiento más antiguo
        </p>
      </div>

      {/* Summary Cards */}
      {response && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card className="p-4 bg-gradient-to-br from-red-50 to-red-100 border-0">
            <div className="text-sm font-medium text-neutral-600">Total Pendiente</div>
            <div className="text-2xl font-bold text-red-900 mt-2">{formatCurrency(response.summary.totalPending)}</div>
            <div className="text-xs text-neutral-600 mt-1">{response.summary.totalRecords} clientes</div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-yellow-50 to-yellow-100 border-0">
            <div className="text-sm font-medium text-neutral-600">Vencidos 1-30 días</div>
            <div className="text-2xl font-bold text-yellow-900 mt-2">{response.summary.byStatus.overdue_1_30}</div>
            <div className="text-xs text-neutral-600 mt-1">en riesgo bajo</div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-orange-50 to-orange-100 border-0">
            <div className="text-sm font-medium text-neutral-600">Vencidos 30-60 días</div>
            <div className="text-2xl font-bold text-orange-900 mt-2">{response.summary.byStatus.overdue_30_60}</div>
            <div className="text-xs text-neutral-600 mt-1">en riesgo moderado</div>
          </Card>

          <Card className="p-4 bg-gradient-to-br from-red-50 to-pink-100 border-0">
            <div className="text-sm font-medium text-neutral-600">Vencidos +60 días</div>
            <div className="text-2xl font-bold text-red-900 mt-2">{response.summary.byStatus.overdue_60_plus}</div>
            <div className="text-xs text-neutral-600 mt-1">en riesgo alto</div>
          </Card>
        </div>
      )}

      {/* Filter Controls */}
      <Card className="p-4 bg-white border border-neutral-200">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Buscar cliente</label>
            <input
              type="text"
              placeholder="Nombre o empresa..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-neutral-700 mb-2">Estado</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 border border-neutral-300 rounded-lg text-sm bg-white"
            >
              <option value="all">Todos</option>
              <option value="current">Al día</option>
              <option value="overdue_1_30">Vencido 1-30 días</option>
              <option value="overdue_30_60">Vencido 30-60 días</option>
              <option value="overdue_60_plus">Vencido +60 días</option>
            </select>
          </div>

          <div className="flex items-end">
            <Button onClick={handleExportCSV} variant="outlined" size="sm" className="w-full">
              <Download size={16} className="mr-2 inline" aria-hidden /> Exportar CSV
            </Button>
          </div>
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
          <p className="text-neutral-600 mt-4">Cargando pagos pendientes...</p>
        </Card>
      )}

      {/* Table */}
      {!isLoading && filteredData.length > 0 && (
        <Card className="overflow-hidden border border-neutral-200">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-neutral-50 border-b border-neutral-200">
                <tr>
                  <th className="px-6 py-3 text-left font-semibold text-neutral-900">Cliente</th>
                  <th className="px-6 py-3 text-right font-semibold text-neutral-900">Total Pendiente</th>
                  <th className="px-6 py-3 text-center font-semibold text-neutral-900">Pagos</th>
                  <th className="px-6 py-3 text-center font-semibold text-neutral-900">Días Vencido</th>
                  <th className="px-6 py-3 text-left font-semibold text-neutral-900">Estado</th>
              </tr>
              </thead>
              <tbody>
                {filteredData.map((payment, idx) => (
                  <tr key={idx} className={idx % 2 === 0 ? 'bg-white' : 'bg-neutral-50'}>
                    <td className="px-6 py-4 text-neutral-900 font-medium">{payment.customerName}</td>
                    <td className="px-6 py-4 text-right text-neutral-900 font-semibold">
                      {formatCurrency(payment.totalPending)}
                    </td>
                    <td className="px-6 py-4 text-center text-neutral-600">{payment.paymentCount}</td>
                    <td className="px-6 py-4 text-center">
                      <span className={payment.oldestDaysOverdue > 0 ? 'text-red-600 font-semibold' : 'text-green-600'}>
                        {payment.oldestDaysOverdue} días
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <Badge variant="error-outlined" className={getStatusColor(payment.status)}>
                        {getStatusLabel(payment.status)}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Empty State */}
      {!isLoading && filteredData.length === 0 && (
        <Card className="p-12 text-center bg-neutral-50">
          <div className="text-3xl mb-2">✓</div>
          <p className="text-neutral-600">
            {searchTerm || statusFilter !== 'all'
              ? 'No se encuentran registros con los filtros aplicados'
              : 'No hay cuentas pendientes de cobro'}
          </p>
        </Card>
      )}
    </div>
  );
}
