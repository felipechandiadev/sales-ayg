// Sales and Cart types
export interface SalesItem {
  productId: string;
  name: string;
  price: number;
  quantity: number;
  total: number; // price * quantity
}

export interface SalesCart {
  customerId: string;
  customerName: string;
  items: SalesItem[];
  subtotal: number;
  tax: number; // To be calculated later
  total: number;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  imageUrl?: string;
  unitId?: string;
  categoryId?: string;
  stock?: number;
}

export interface GetProductsParams {
  search?: string;
  page?: number;
  limit?: number;
}

export interface GetProductsResponse {
  data: Product[];
  total: number;
}
