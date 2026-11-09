'use client';

import { useMemo } from 'react';
import { useSearchParams } from '@felipechandiadev/ui';
import { parseSortParams, sortRows } from '@/shared/utils/sort-rows';

type ColumnLike = { field: string; type?: string };

/**
 * Ordena las filas de una tabla en memoria según sort/sortField de la URL.
 * El DataGrid de kai marca la cabecera activa pero no reordena: las filas llegan completas
 * y este hook las ordena antes de pasarlas al grid.
 */
export function useUrlSortedRows<T extends object>(rows: T[], columns: ColumnLike[]): T[] {
  const searchParams = useSearchParams();
  const { field, direction } = parseSortParams((key) => searchParams.get(key));

  const declaredTypes = useMemo(
    () => Object.fromEntries(columns.map((c) => [c.field, c.type])),
    [columns],
  );

  return useMemo(() => sortRows(rows, field, direction, declaredTypes), [rows, field, direction, declaredTypes]);
}
