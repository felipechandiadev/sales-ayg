// Types used across sales feature

export interface AttachedMedia {
  id: string;
  fileName: string;
  mimeType: string;
  fileSize?: number;
  fileUrl: string;
  uploadedAt?: string;
}

export interface SaleNote {
  id: string;
  documentNumber: string;
  customerName: string;
  sellerName?: string;
  amount?: number;
  netAmount?: number;
  taxAmount?: number;
  itemsCount?: number;
  total?: number;
  status: string;
  createdAt: string;
  attachedMedia?: AttachedMedia[];
  mediaCount?: number;
  invoiceFolio?: string | null;
  metadata?: {
    items?: Array<{
      productId: string;
      productName: string;
      quantity: number;
      unitPrice: number;
      total: number;
    }>;
    netAmount?: number;
    taxAmount?: number;
  };
  customer?: {
    person?: {
      firstName?: string;
      lastName?: string;
      businessName?: string;
      documentType?: string;
      documentNumber?: string;
      address?: string;
      phone?: string;
      email?: string;
    };
  };
  seller?: {
    id?: string;
    userName?: string;
    person?: {
      firstName?: string;
      lastName?: string;
      businessName?: string;
    };
  };
}

export interface Sale {
  id: string;
  documentNumber: string;
  amount: number;
  customerName: string;
  sellerName?: string;
  createdAt: string;
  status: string;
  attachedMedia?: AttachedMedia[];
  mediaCount?: number;
}

export interface CreditNote {
  id: string;
  referenceDocument: string;
  amount: number;
  createdAt: string;
}

/** Persona tal como la devuelve el backend dentro de un cliente. */
interface RawPerson {
  firstName?: string;
  lastName?: string;
  businessName?: string;
}

/** Transacción cruda del backend; la pantalla la convierte a SaleNote, Sale o CreditNote. */
export interface RawTransaction {
  id: string;
  documentNumber: string;
  amount?: number | string;
  status: string;
  createdAt: string;
  invoiceFolio?: string | null;
  referenceDocumentNumber: string;
  saleOrderDocumentNumber?: string | null;
  customerName?: string;
  sellerName?: string;
  itemsCount?: number;
  mediaCount?: number;
  netAmount?: number | string;
  taxAmount?: number | string;
  metadata?: SaleNote['metadata'];
  attachedMedia?: AttachedMedia[];
  seller?: SaleNote['seller'];
  customer?: (RawPerson & { person?: RawPerson }) | undefined;
}
