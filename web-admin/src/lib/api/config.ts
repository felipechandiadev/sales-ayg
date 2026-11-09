/**
 * URL pública del backend, para código que corre en el navegador (sockets, páginas de error).
 * NEXT_PUBLIC_* se incrusta en el build, así que el valor debe definirse al compilar.
 */
export const PUBLIC_API_URL: string = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3020';
