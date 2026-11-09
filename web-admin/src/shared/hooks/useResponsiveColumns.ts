'use client';

import { useEffect, useMemo, useState } from 'react';
import { ACTIONS_FIELD, columnsForScreen, type ColumnLike } from './column-visibility';

/**
 * Detecta móvil con matchMedia al montar y en cada cambio de tamaño.
 * No usa useScreenSize de kai: esa función solo calcula isMobile en el primer evento resize,
 * así que en un teléfono la página carga con el valor de escritorio.
 */
function useIsMobile(): boolean {
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const query = window.matchMedia('(max-width: 639.98px)');
    const update = () => setIsMobile(query.matches);
    update();
    query.addEventListener('change', update);
    return () => query.removeEventListener('change', update);
  }, []);
  return isMobile;
}

export function useResponsiveColumns<T extends ColumnLike>(
  columns: T[],
  priority: readonly string[],
  actionsField: string = ACTIONS_FIELD,
): T[] {
  const isMobile = useIsMobile();
  return useMemo(
    () => columnsForScreen(columns, priority, isMobile, actionsField),
    [columns, priority, isMobile, actionsField],
  );
}
