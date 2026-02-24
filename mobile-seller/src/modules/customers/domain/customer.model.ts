export interface Person {
  id: string;
  firstName: string;
  lastName: string;
  businessName?: string;
  documentNumber: string;
  email?: string;
  phone?: string;
  address?: string;
  region?: string;
  commune?: string;
}

export interface Customer {
  id: string;
  person: Person;
  creditLimit: number;
  currentBalance: number;
  paymentTermsDays: number;
  assignedSeller?: any;
  createdAt: Date;
  updatedAt: Date;
}

export interface GetCustomersParams {
  search?: string;
  limit?: number;
  offset?: number;
  sellerId?: string;
}

export interface GetCustomersResponse {
  data: Customer[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}
