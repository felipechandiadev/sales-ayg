'use client';

import { useEffect } from 'react';
import { logger } from '@/shared/utils/logger';

/**
 * ErrorHandlerProvider
 * Captura errores de websocket y conexión para evitar que aparezcan en la consola
 * Los errores se manejan silenciosamente o se redirigen al error boundary
 */
export function ErrorHandlerProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Capturar errores sin manejo
    const handleError = (event: ErrorEvent) => {
      // Ignorar errores de websocket/conexión silenciosamente
      if (
        event.message?.includes('websocket') ||
        event.message?.includes('WebSocket') ||
        event.message?.includes('network') ||
        event.message?.includes('fetch') ||
        event.message?.includes('Connection refused') ||
        event.message?.includes('ECONNREFUSED') ||
        event.message?.includes('socket')
      ) {
        // Prevenir que el error se propague
        event.preventDefault();
        logger.debug('Conexión con servidor perdida (error capturado)');
        return true;
      }
    };

    // Capturar rechazos de promesas no manejadas
    const handleUnhandledRejection = (event: PromiseRejectionEvent) => {
      const message = event.reason?.message || String(event.reason);
      
      if (
        message?.includes('websocket') ||
        message?.includes('WebSocket') ||
        message?.includes('network') ||
        message?.includes('fetch failed') ||
        message?.includes('ECONNREFUSED') ||
        message?.includes('socket')
      ) {
        // Prevenir que el rechazo se propague
        event.preventDefault();
        logger.debug('Promesa rechazada por conexión (error capturado)');
        return true;
      }
    };

    // Event listener para errores globales
    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection as EventListener);

    // Interceptar console.error para filtrar mensajes de websocket
    const originalConsoleError = console.error;
    console.error = (...args: unknown[]) => {
      const message = String(args[0]);
      
      // No mostrar errores de websocket/conexión en la consola
      if (
        message?.includes('websocket') ||
        message?.includes('WebSocket') ||
        message?.includes('[object Object]') ||
        message?.includes('network request')
      ) {
        logger.debug('Error de conexión (silenciado):', message);
        return;
      }
      
      // Mostrar otros errores normalmente
      originalConsoleError.apply(console, args);
    };

    return () => {
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection as EventListener);
      console.error = originalConsoleError;
    };
  }, []);

  return <>{children}</>;
}
