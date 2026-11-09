'use client';

import { useMemo } from 'react';
import { useScreenSize } from '@felipechandiadev/ui';
import { ACTIONS_FIELD, columnsForScreen, type ColumnLike } from './column-visibility';

export function useResponsiveColumns<T extends ColumnLike>(
  columns: T[],
  priority: readonly string[],
  actionsField: string = ACTIONS_FIELD,
): T[] {
  const { isMobile } = useScreenSize();
  return useMemo(
    () => columnsForScreen(columns, priority, isMobile, actionsField),
    [columns, priority, isMobile, actionsField],
  );
}
