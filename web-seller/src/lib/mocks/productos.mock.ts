export interface Producto {
  id: string;
  nombre: string;
  precio: number;
  unidad: string;
}

export const PRODUCTOS_MOCK: Producto[] = [
  {
    id: 'prod-001',
    nombre: 'Harina Selecta 1kg',
    precio: 1200,
    unidad: 'Unid',
  },
  {
    id: 'prod-002',
    nombre: 'Aceite Vegetal 900ml',
    precio: 2500,
    unidad: 'Unid',
  },
  {
    id: 'prod-003',
    nombre: 'Arroz Grado 1 (Saco)',
    precio: 18000,
    unidad: 'Saco',
  },
  {
    id: 'prod-004',
    nombre: 'Azúcar Granulada 1kg',
    precio: 1100,
    unidad: 'Unid',
  },
  {
    id: 'prod-005',
    nombre: 'Fideos Espagueti 400g',
    precio: 850,
    unidad: 'Unid',
  },
];
