export interface Unit {
  id: string;
  name: string;
  symbol: string;
  dimension: 'MASS' | 'VOLUME' | 'COUNT';
  conversionFactor: number;
  allowDecimals: boolean;
  isBase: boolean;
  baseUnitId?: string | null;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUnitDTO {
  name: string;
  symbol: string;
  dimension: 'MASS' | 'VOLUME' | 'COUNT';
  conversionFactor: number;
  allowDecimals?: boolean;
  isBase?: boolean;
  baseUnitId?: string | null;
}

export interface UpdateUnitDTO {
  name?: string;
  symbol?: string;
  dimension?: 'MASS' | 'VOLUME' | 'COUNT';
  conversionFactor?: number;
  allowDecimals?: boolean;
  isBase?: boolean;
  baseUnitId?: string | null;
  active?: boolean;
}
