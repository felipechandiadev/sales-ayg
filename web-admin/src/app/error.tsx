'use client';

import { PUBLIC_API_URL } from '@/lib/api/config';
import { useEffect, useState } from 'react';
import { Card } from '@felipechandiadev/ui';
import { Button } from '@felipechandiadev/ui';

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  const [isBackendDown, setIsBackendDown] = useState(false);

  useEffect(() => {
    console.error('Error en web-admin:', error);

    // Verificar si el backend está disponible
    checkBackendStatus();
  }, [error]);

  const checkBackendStatus = async () => {
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 3000);
      
      const response = await fetch(`${PUBLIC_API_URL}/media/health`, {
        method: 'GET',
        signal: controller.signal,
      }).catch(() => null);
      
      clearTimeout(timeoutId);
      
      if (!response || !response.ok) {
        setIsBackendDown(true);
      }
    } catch {
      setIsBackendDown(true);
    }
  };

  const isConnectionError = 
    error.message?.includes('fetch') || 
    error.message?.includes('network') || 
    error.message?.includes('websocket') ||
    error.message?.includes('ECONNREFUSED') ||
    error.message?.includes('ETIMEDOUT') ||
    error.message?.includes('ERR_') ||
    isBackendDown;

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 to-orange-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md bg-white shadow-lg">
        <div className="p-8 text-center space-y-4">
          {/* Error Icon */}
          <div className="text-5xl font-bold text-red-500">⚠️</div>

          {/* Error Title */}
          <h1 className="text-2xl font-bold text-gray-900">
            {isConnectionError ? 'Servidor No Disponible' : 'Error'}
          </h1>

          {/* Error Description */}
          <p className="text-gray-600 text-sm">
            {isConnectionError ? (
              <>
                <span className="block font-semibold mb-2">No se puede conectar al backend</span>
                <span className="text-xs">
                  El servidor no está ejecutándose o es inaccesible en{' '}
                  <code className="bg-gray-100 px-2 py-1 rounded text-red-600">{PUBLIC_API_URL}</code>
                </span>
              </>
            ) : (
              <>
                <span className="block font-semibold mb-2">Algo salió mal</span>
                <span className="text-xs text-gray-500">
                  {error.message || 'Ocurrió un error inesperado'}
                </span>
              </>
            )}
          </p>

          {/* Troubleshooting Tips */}
          <div className="bg-blue-50 border border-blue-200 rounded p-4 text-left space-y-3">
            <p className="text-xs font-bold text-blue-900">📋 Checklist de Solución:</p>
            
            <div className="space-y-2">
              <div className="flex items-start gap-2">
                <span className="text-blue-600">1️⃣</span>
                <div className="text-xs text-blue-800">
                  <p className="font-bold">Inicia el backend:</p>
                  <code className="bg-white px-2 py-1 rounded text-red-600 block mt-1">
                    cd backend && npm run dev
                  </code>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <span className="text-blue-600">2️⃣</span>
                <div className="text-xs text-blue-800">
                  <p className="font-bold">Espera que la terminal muestre &quot;Listening on&quot;</p>
                </div>
              </div>

              <div className="flex items-start gap-2">
                <span className="text-blue-600">3️⃣</span>
                <div className="text-xs text-blue-800">
                  <p className="font-bold">Recarga esta página:</p>
                  <code className="bg-white px-2 py-1 rounded text-gray-600">Ctrl+Shift+R (o Cmd+Shift+R)</code>
                </div>
              </div>
            </div>

            <div className="pt-2 border-t border-blue-200">
              <p className="text-xs text-blue-800 font-bold">🔗 Servicio debe correr en:</p>
              <code className="text-xs bg-white px-2 py-1 rounded text-red-600 block mt-1">
                {PUBLIC_API_URL}
              </code>
            </div>
          </div>

          {/* Buttons */}
          <div className="flex gap-2 pt-4">
            <Button
              variant="outlined"
              onClick={() => window.location.href = '/'}
              className="flex-1"
            >
              Ir al Inicio
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                // Hard refresh
                window.location.href = window.location.href;
              }}
              className="flex-1"
            >
              Reintentar
            </Button>
          </div>

          {/* Error Details (Debug) */}
          {process.env.NODE_ENV === 'development' && (
            <div className="mt-6 pt-4 border-t border-gray-200">
              <details className="text-left">
                <summary className="text-xs font-mono text-gray-500 cursor-pointer hover:text-gray-700">
                  📝 Detalles técnicos (desarrollo)
                </summary>
                <pre className="mt-2 text-xs bg-gray-900 text-gray-100 p-3 rounded overflow-auto max-h-48">
                  {error.message}
                  {error.stack && `\n\n${error.stack}`}
                  {error.digest && `\n\nDigest: ${error.digest}`}
                </pre>
              </details>
            </div>
          )}
        </div>
      </Card>
    </div>
  );
}
