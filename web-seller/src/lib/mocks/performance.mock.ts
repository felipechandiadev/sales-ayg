export interface PerformanceData {
  ventasMes: number;
  recaudadoMes: number;
  efectivoEnMano: number;
  porcentajeComision: number;
  comisionTotal: number;
  metaMensual: number;
}

export const PERFORMANCE_MOCK: PerformanceData = {
  ventasMes: 4580200,
  recaudadoMes: 3150000,
  efectivoEnMano: 450000,
  porcentajeComision: 2.5,
  comisionTotal: 114505,
  metaMensual: 6000000,
};
