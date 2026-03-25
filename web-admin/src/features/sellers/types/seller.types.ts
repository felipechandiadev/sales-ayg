export interface SellerPerson {
  firstName?: string;
  lastName?: string;
  documentNumber?: string;
}

export interface SellerUser {
  id: string;
  userName: string;
  mail: string;
  rol: 'ADMIN' | 'SELLER';
  person?: SellerPerson;
}

export interface CommissionHistoryItem {
  date: string;
  oldCommission: number;
  newCommission: number;
}

export interface Seller {
  id: string;
  user: SellerUser;
  commissionPercentage: number;
  commissionHistory?: CommissionHistoryItem[];
  createdAt: string;
  updatedAt: string;
}

export interface UpdateSellerCommissionDTO {
  newCommission: number;
}