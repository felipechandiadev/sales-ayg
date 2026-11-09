/** Lógica pura de columnas responsive: sin dependencias de React ni del design system (testeable en Node). */

export type ColumnLike = { field: string; hide?: boolean };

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
  return columns.map((column) =>
    column.field === actionsField || priority.includes(column.field)
      ? column
      : { ...column, hide: true },
  );
}
