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
}
