export interface ProductoUnit {
  id: string;
  name: string;
  abbreviation?: string;
}

export interface ProductoCategory {
  id: string;
  name: string;
}

export interface Producto {
  id: string;
  name: string;
  description?: string;
  sku: string;
  price: number;
  unitId: string;
  unit: ProductoUnit;
  categoryId?: string;
  category?: ProductoCategory;
  barcode?: string;
  active: boolean;
  createdAt: string;
  updatedAt: string;
  deletedAt?: string | null;
  // Image will be loaded separately
  imageUrl?: string;
}

export interface CreateProductoDTO {
  name: string;
  description?: string;
  price: number;
  unitId: string;
  categoryId?: string;
  barcode?: string;
}
