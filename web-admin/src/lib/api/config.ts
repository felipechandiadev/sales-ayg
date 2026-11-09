/**
 * Direcciones del backend. Es el único lugar donde aparece un valor por defecto de desarrollo.
 *
 * - PUBLIC_API_URL: código que corre en el navegador (sockets, pantallas de error, cambio de contraseña).
 *   NEXT_PUBLIC_* se incrusta en el build: el valor debe definirse al compilar.
 * - SERVER_API_URL: acciones y rutas del servidor. Prefiere BACKEND_API_URL (red interna) y cae en la pública.
 *
 * En producción ambas variables deben estar definidas; el valor por defecto solo sirve en desarrollo local.
 */
const DEVELOPMENT_BACKEND_URL = 'http://localhost:3020';

export const PUBLIC_API_URL: string = process.env.NEXT_PUBLIC_API_URL || DEVELOPMENT_BACKEND_URL;

export const SERVER_API_URL: string = process.env.BACKEND_API_URL || PUBLIC_API_URL;
