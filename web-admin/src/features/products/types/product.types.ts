export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  unitId: string;
  // backend may include relation object; store either id or object
  category?: string | { id: string; name: string };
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
