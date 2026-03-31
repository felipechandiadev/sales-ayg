export interface Cliente {
  id: string;
  nombre: string;
  credito: number;
  deuda: number;
  estado: 'activo' | 'alerta' | 'bloqueado';
  contacto: {
    telefono: string;
    email: string;
    direccion: string;
  };
  paymentTermsDays?: number;
  assignedSellerId?: string | null;
  documentNumber?: string;
  region?: string;
  commune?: string;
}
