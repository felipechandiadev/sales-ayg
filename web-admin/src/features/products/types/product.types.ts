export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  unitId: string;
  // backend may include relation object; store either id or object
  category?: string | { id: string; name: string };
  // Images are now fetched from Media entity (entityType='product', entityId=productId)
  imageUrl?: string; // deprecated - kept for backwards compatibility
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
