export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  unitId: string;
  category?: string;
  imageUrl?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface CreateProductDTO {
  name: string;
  description?: string;
  price: number;
  unitId: string; // Required - unit ID
  categoryId?: string;
}

export interface UpdateProductDTO {
  id: string;
  name?: string;
  description?: string;
  price?: number;
  unitId?: string;
  categoryId?: string;
  imageUrl?: string;
}
