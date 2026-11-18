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

const CONFIGURED_PUBLIC_API_URL: string = process.env.NEXT_PUBLIC_API_URL || DEVELOPMENT_BACKEND_URL;

/**
 * En el navegador, si la API apunta a localhost pero la página se abre por otro nombre
 * (p. ej. la IP de la LAN desde un celular), "localhost" sería el propio dispositivo.
 * Se reutiliza el host de la página con el puerto de la API.
 */
function resolvePublicApiUrl(configured: string): string {
  if (typeof window === 'undefined') return configured;
  try {
    const url = new URL(configured);
    const isLoopback = url.hostname === 'localhost' || url.hostname === '127.0.0.1';
    if (isLoopback && window.location.hostname !== url.hostname) {
      url.hostname = window.location.hostname;
      return url.origin;
    }
  } catch {
    // URL inválida: se deja tal cual
  }
  return configured;
}

export const PUBLIC_API_URL: string = resolvePublicApiUrl(CONFIGURED_PUBLIC_API_URL);

export const SERVER_API_URL: string = process.env.BACKEND_API_URL || CONFIGURED_PUBLIC_API_URL;
