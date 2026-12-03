/**
 * Shared utilities for seed data generation
 */
import { v4 as uuidv4 } from 'uuid';

/**
 * Generate realistic Chilean business names for sellers
 */
export function generateSellerNames(): string[] {
  return [
    'Carlos Contreras',
    'María González',
    'Jose Luis Rodríguez',
    'Ana María Flores',
    'Roberto Silva',
    'Patricia Mendoza',
    'Fernando López',
    'Catalina Morales',
    'Diego Ramírez',
    'Claudia Reyes',
  ];
}

/**
 * Generate realistic Chilean customer names
 */
export function generateCustomerNames(): string[] {
  const firstNames = [
    'Juan', 'Carlos', 'Pedro', 'Luis', 'Jorge', 'Miguel', 'Francisco', 'Roberto',
    'María', 'Carmen', 'Rosa', 'Francisca', 'Beatriz', 'Antonia', 'Juana', 'Dolores',
    'Ana', 'Elena', 'Isabel', 'Catalina', 'Patricia', 'Gloria', 'Ester', 'Lucia'
  ];

  const lastNames = [
    'García', 'Rodríguez', 'Martínez', 'López', 'González', 'Sánchez', 'Pérez', 'Flores',
    'Morales', 'Reyes', 'Silva', 'Ramírez', 'Contreras', 'Méndez', 'Vásquez', 'Castillo',
    'Muñoz', 'Figueroa', 'Gutierrez', 'Rojas', 'Fernández', 'Alarcón', 'Miranda', 'Navarro'
  ];

  const names: string[] = [];
  for (let i = 0; i < 50; i++) {
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    const secondLastName = lastNames[Math.floor(Math.random() * lastNames.length)];
    names.push(`${firstName} ${lastName} ${secondLastName}`);
  }

  return names;
}

/**
 * Generate realistic Chilean business names
 */
export function generateBusinessNames(): string[] {
  const types = [
    'Empresa',
    'Distribuidora',
    'Comercial',
    'Almacén',
    'Tienda',
    'Venta',
    'Acopio',
    'Molienda',
  ];

  const names = [
    'El Huerto', 'Las Tres Chacras', 'Campos Dorados', 'La Cosecha',
    'Valle del Maipo', 'Tierra Fértil', 'Los Molinos', 'Arroz Gold',
    'Arrocería Central', 'Granos Frescos', 'Premium Rice', 'Buen Grano',
    'Mercado del Pueblo', 'Casa del Arroz', 'Grano de Oro', 'Top Quality'
  ];

  const businesses: string[] = [];
  for (let i = 0; i < 50; i++) {
    const type = types[Math.floor(Math.random() * types.length)];
    const name = names[Math.floor(Math.random() * names.length)];
    businesses.push(`${type} ${name} ${i + 1}`);
  }

  return businesses;
}

/**
 * Generate realistic RUT numbers (Chilean ID)
 */
export function generateRUT(index: number): string {
  // Format: XX.XXX.XXX-K (simplified for demo)
  const num = 10000000 + index * 1000;
  const verifierDigits = '0123456789KK'; // Simplified, not actual RUT verification
  const verifier = verifierDigits[Math.floor(Math.random() * 11)];
  return `${(num).toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')}-${verifier}`;
}

/**
 * Generate realistic email based on name
 */
export function generateEmail(fullName: string, domain: string = 'arroceria.cl'): string {
  const nameParts = fullName.toLowerCase().split(' ');
  const firstName = nameParts[0];
  const lastName = nameParts[nameParts.length - 1];
  const random = Math.floor(Math.random() * 10000);
  return `${firstName}.${lastName}${random > 1000 ? random : ''}@${domain}`;
}

/**
 * Generate realistic phone number (Chilean format)
 */
export function generatePhoneNumber(): string {
  const prefix = [92, 93, 94, 95, 96, 97, 98, 99];
  const prefixChoice = prefix[Math.floor(Math.random() * prefix.length)];
  const number = Math.floor(Math.random() * 10000000);
  return `+56${prefixChoice}${number.toString().padStart(7, '0')}`;
}

/**
 * Generate realistic address in Santiago
 */
export function generateAddress(): string {
  const streets = [
    'Calle Central', 'Avenida Principal', 'Calle 1', 'Calle 5', 'Pasaje del Mercado',
    'Camino Rural', 'Avenida Los Comerciantes', 'Calle de la República', 'Avenida Comercio'
  ];

  const communes = [
    'Puente Alto', 'La Florida', 'San Bernardo', 'Pirque', 'Colina',
    'Curicó', 'Talca', 'Chillán', 'Santiago', 'Maipú'
  ];

  const street = streets[Math.floor(Math.random() * streets.length)];
  const number = Math.floor(Math.random() * 9000) + 100;
  const commune = communes[Math.floor(Math.random() * communes.length)];

  return `${street} ${number}, ${commune}`;
}

/**
 * Generate realistic credit limit ranges
 */
export function generateCreditLimit(): number {
  const baseAmounts = [50000, 75000, 100000, 150000, 200000];
  const base = baseAmounts[Math.floor(Math.random() * baseAmounts.length)];
  const variance = Math.floor(Math.random() * 0.2 * base); // +/- 10%
  return base + (Math.random() > 0.5 ? variance : -variance);
}

/**
 * Generate realistic payment terms in days
 */
export function generatePaymentTerms(): number {
  const terms = [30, 45, 60];
  return terms[Math.floor(Math.random() * terms.length)];
}

/**
 * Generate commission percentage for sellers
 * Returns values between 5% - 15% for realistic seller commissions
 */
export function generateCommissionPercentage(): number {
  return parseFloat((Math.random() * 10 + 5).toFixed(2)); // 5% - 15%
}

/**
 * Generate realistic product prices
 */
export function generateProductPrice(basePrice: number = 1000): number {
  const variance = Math.random() * 0.3 * basePrice; // +/- 15%
  return parseFloat((basePrice + (Math.random() > 0.5 ? variance : -variance)).toFixed(0));
}

/**
 * Generate realistic quantity for an order
 */
export function generateQuantity(maxQuantity: number = 100): number {
  return Math.floor(Math.random() * maxQuantity) + 1;
}

/**
 * Format currency for display
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('es-CL', {
    style: 'currency',
    currency: 'CLP',
  }).format(amount);
}

/**
 * Generate unique document number
 */
export function generateDocumentNumber(prefix: string, index: number): string {
  const sequential = (index + 1).toString().padStart(6, '0');
  return `${prefix}-${sequential}`;
}

/**
 * Calculate VAT (19% in Chile)
 */
export function calculateVAT(amount: number): number {
  return parseFloat((amount * 0.19).toFixed(2));
}

/**
 * Calculate total with VAT
 */
export function calculateTotalWithVAT(subtotal: number): { subtotal: number; vat: number; total: number } {
  const vat = calculateVAT(subtotal);
  const total = subtotal + vat;
  return {
    subtotal: parseFloat(subtotal.toFixed(2)),
    vat: parseFloat(vat.toFixed(2)),
    total: parseFloat(total.toFixed(2)),
  };
}

/**
 * Generate date within range
 */
export function generateDateInRange(startDate: Date, endDate: Date): Date {
  const start = startDate.getTime();
  const end = endDate.getTime();
  const randomTime = start + Math.random() * (end - start);
  return new Date(randomTime);
}

/**
 * Add days to date
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/**
 * Log with timestamp
 */
export function logWithTime(message: string, data?: unknown): void {
  const timestamp = new Date().toISOString();
  if (data) {
    console.log(`[${timestamp}] ${message}`, data);
  } else {
    console.log(`[${timestamp}] ${message}`);
  }
}

/**
 * Generate UUID
 */
export function generateUUID(): string {
  return uuidv4();
}

/**
 * Create progress bar for console
 */
export function createProgressBar(current: number, total: number, width: number = 30): string {
  const percentage = Math.round((current / total) * 100);
  const filled = Math.round((percentage * width) / 100);
  const empty = width - filled;

  const bar = '█'.repeat(filled) + '░'.repeat(empty);
  return `[${bar}] ${percentage}%`;
}

/**
 * Fecha de creación de una venta de demo, determinista por índice.
 * - Mes anterior: días 1–25, siempre en el pasado.
 * - Mes actual: nunca después de hoy; si cae hoy, la hora tampoco es posterior a la actual.
 * - Hora entre 9:00 y 17:00 (no medianoche), minutos variables.
 */
export function demoSaleDate(now: Date, isPreviousMonth: boolean, index: number): Date {
  const baseDay = (index % 25) + 1;
  const year = now.getFullYear();
  const month = isPreviousMonth ? now.getMonth() - 1 : now.getMonth();
  let day = baseDay;
  let hour = 9 + (index % 9);
  const minute = (index * 7) % 60;

  if (!isPreviousMonth) {
    // reparte las ventas entre el día 1 y hoy, sin pasar de hoy
    day = (index % now.getDate()) + 1;
    if (day === now.getDate() && hour > now.getHours()) hour = now.getHours();
  }
  return new Date(year, month, day, hour, minute, 0, 0);
}
