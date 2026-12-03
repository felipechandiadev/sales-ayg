/** Lógica pura de columnas responsive: sin dependencias de React ni del design system (testeable en Node). */

export type ColumnLike = { field: string; hide?: boolean; width?: number; flex?: number; minWidth?: number };

/** Nombre de la columna de acciones en las tablas de la app. Nunca se oculta. */
export const ACTIONS_FIELD = 'actions';

/**
 * En pantallas pequeñas deja visibles solo las columnas prioritarias y la de acciones.
 * Las demás se marcan con `hide` (el DataGrid de kai las oculta). En escritorio no cambia nada.
 * Función pura: el hook de abajo solo la alimenta con el ancho de pantalla.
 */
export function columnsForScreen<T extends ColumnLike>(
  columns: T[],
  priority: readonly string[],
  isMobile: boolean,
  actionsField: string = ACTIONS_FIELD,
): T[] {
  if (!isMobile) return columns;
  return columns.map((column) => {
    if (column.field === actionsField) return column;
    if (!priority.includes(column.field)) return { ...column, hide: true };
    // Anchos fijos de escritorio (150 + 130 + ...) desbordan una pantalla de 375px y la columna fija
    // de acciones termina tapando el monto. En móvil las columnas visibles se reparten el espacio.
    const rest = { ...column };
    delete rest.width;
    return { ...rest, flex: column.flex ?? 1, minWidth: column.minWidth ?? 70 } as T;
  });
}
