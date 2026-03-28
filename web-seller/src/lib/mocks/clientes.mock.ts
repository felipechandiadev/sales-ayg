export interface ClienteMock {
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

export const CLIENTES_MOCK: ClienteMock[] = [
  {
    id: 'cli-001',
    nombre: 'Abarrotes Doña María',
    credito: 150000,
    deuda: 25000,
    estado: 'activo',
    contacto: {
      telefono: '+56 9 1234 5600',
      email: 'maria@abarrotes.cl',
      direccion: 'Calle Principal 123',
    },
  },
  {
    id: 'cli-002',
    nombre: 'Botillería El Paso',
    credito: 50000,
    deuda: 45000,
    estado: 'alerta',
    contacto: {
      telefono: '+56 9 1234 5601',
      email: 'contacto@elpaso.cl',
      direccion: 'Av. Central 456',
    },
  },
  {
    id: 'cli-003',
    nombre: 'Minimarket Central',
    credito: 300000,
    deuda: 0,
    estado: 'activo',
    contacto: {
      telefono: '+56 9 1234 5602',
      email: 'ventas@minicentral.cl',
      direccion: 'Centro Comercial A, Local 10',
    },
  },
  {
    id: 'cli-004',
    nombre: 'Almacén Parral',
    credito: 10000,
    deuda: 12000,
    estado: 'bloqueado',
    contacto: {
      telefono: '+56 9 1234 5603',
      email: 'parral@almacen.cl',
      direccion: 'Parral, Región del Maule',
    },
  },
  {
    id: 'cli-005',
    nombre: 'Supermercado Los Andes',
    credito: 200000,
    deuda: 5000,
    estado: 'activo',
    contacto: {
      telefono: '+56 9 1234 5604',
      email: 'info@losandes.cl',
      direccion: 'Av. Los Andes 789',
    },
  },
  {
    id: 'cli-006',
    nombre: 'Tienda Don Jorge',
    credito: 75000,
    deuda: 0,
    estado: 'activo',
    contacto: {
      telefono: '+56 9 1234 5605',
      email: 'jorge@tienda.cl',
      direccion: 'Pasaje Sur 234',
    },
  },
  {
    id: 'cli-007',
    nombre: 'Almacén Familiar',
    credito: 100000,
    deuda: 50000,
    estado: 'alerta',
    contacto: {
      telefono: '+56 9 1234 5606',
      email: 'familiar@almacen.cl',
      direccion: 'Barrio Residencial',
    },
  },
  {
    id: 'cli-008',
    nombre: 'Despensa Bella Vista',
    credito: 120000,
    deuda: 0,
    estado: 'activo',
    contacto: {
      telefono: '+56 9 1234 5607',
      email: 'despensa@bellavista.cl',
      direccion: 'Bella Vista, Módulo 45',
    },
  },
  {
    id: 'cli-009',
    nombre: 'Minimarket San Pablo',
    credito: 80000,
    deuda: 30000,
    estado: 'activo',
    contacto: {
      telefono: '+56 9 1234 5608',
      email: 'sanpablo@mini.cl',
      direccion: 'San Pablo esquina Norte',
    },
  },
  {
    id: 'cli-010',
    nombre: 'Comercial Metropolitano',
    credito: 250000,
    deuda: 100000,
    estado: 'alerta',
    contacto: {
      telefono: '+56 9 1234 5609',
      email: 'comercial@metro.cl',
      direccion: 'Zona Metropolitana, Sector 2',
    },
  },
];
