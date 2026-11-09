'use client';

import { PUBLIC_API_URL } from '@/lib/api/config';
interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  const isWebsocketError = error.message?.includes('websocket') || 
                           error.message?.includes('socket') ||
                           error.message?.includes('connection');

  return (
    <html lang="es">
      <body style={{ margin: 0, padding: 0 }}>
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'linear-gradient(135deg, #fef2f2 0%, #fed7aa 100%)',
          padding: '16px',
          fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", "Roboto", sans-serif'
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '12px',
            boxShadow: '0 20px 40px rgba(0,0,0,0.15)',
            padding: '40px',
            maxWidth: '500px',
            width: '100%',
            textAlign: 'center'
          }}>
            {/* Icon */}
            <div style={{ fontSize: '60px', marginBottom: '20px', animation: 'pulse 2s infinite' }}>
              {isWebsocketError ? '🔌' : '🔴'}
            </div>

            {/* Title */}
            <h1 style={{
              fontSize: '28px',
              fontWeight: '700',
              color: '#1f2937',
              margin: '0 0 12px 0'
            }}>
              {isWebsocketError ? 'Conexión Perdida' : 'Error del Sistema'}
            </h1>

            {/* Description */}
            <p style={{
              color: '#6b7280',
              fontSize: '16px',
              margin: '0 0 20px 0',
              lineHeight: '1.6'
            }}>
              {isWebsocketError 
                ? 'El servidor backend no está disponible o la conexión fue interrumpida.'
                : 'Ocurrió un error crítico en la aplicación.'}
            </p>

            {/* Solution Box */}
            <div style={{
              background: 'linear-gradient(135deg, #dbeafe 0%, #bfdbfe 100%)',
              border: '2px solid #0ea5e9',
              borderRadius: '8px',
              padding: '16px',
              marginBottom: '24px',
              textAlign: 'left'
            }}>
              <p style={{
                fontWeight: '700',
                color: '#0369a1',
                fontSize: '14px',
                margin: '0 0 12px 0'
              }}>
                🛠️ Cómo resolver:
              </p>

              <div style={{
                color: '#0c4a6e',
                fontSize: '13px',
                lineHeight: '1.8',
                margin: 0
              }}>
                <p style={{ margin: '0 0 10px 0', fontWeight: '600' }}>
                  Paso 1: Abre una terminal y navega al backend
                </p>
                <code style={{
                  display: 'block',
                  background: 'white',
                  padding: '8px 12px',
                  borderRadius: '4px',
                  marginBottom: '10px',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  color: '#dc2626'
                }}>
                  cd backend
                </code>

                <p style={{ margin: '0 0 10px 0', fontWeight: '600' }}>
                  Paso 2: Inicia el servidor
                </p>
                <code style={{
                  display: 'block',
                  background: 'white',
                  padding: '8px 12px',
                  borderRadius: '4px',
                  marginBottom: '10px',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  color: '#dc2626'
                }}>
                  npm run dev
                </code>

                <p style={{ margin: '0 0 10px 0', fontWeight: '600' }}>
                  Paso 3: Recarga esta página
                </p>
                <code style={{
                  display: 'block',
                  background: 'white',
                  padding: '8px 12px',
                  borderRadius: '4px',
                  fontFamily: 'monospace',
                  fontSize: '12px',
                  color: '#666'
                }}>
                  Ctrl+Shift+R (Cmd+Shift+R en Mac)
                </code>
              </div>

              <div style={{
                marginTop: '12px',
                paddingTop: '12px',
                borderTop: '1px solid #7dd3fc',
                fontSize: '12px',
                color: '#0c4a6e'
              }}>
                <strong>✔️ Verifica que el backend corre en:</strong><br />
                <code style={{ color: '#dc2626' }}>{PUBLIC_API_URL}</code>
              </div>
            </div>

            {/* Error Details */}
            <div style={{
              background: '#f3f4f6',
              borderRadius: '8px',
              padding: '12px',
              marginBottom: '20px',
              maxHeight: '150px',
              overflow: 'auto'
            }}>
              <p style={{
                margin: '0 0 8px 0',
                fontSize: '11px',
                fontWeight: '700',
                color: '#6b7280',
                textAlign: 'left'
              }}>
                📝 Detalles del error:
              </p>
              <pre style={{
                margin: 0,
                fontSize: '11px',
                color: '#374151',
                fontFamily: 'monospace',
                textAlign: 'left',
                whiteSpace: 'pre-wrap',
                wordWrap: 'break-word'
              }}>
                {error.message || 'Error desconocido'}
                {error.digest && `\n\nID: ${error.digest}`}
              </pre>
            </div>

            {/* Buttons */}
            <div style={{
              display: 'flex',
              gap: '12px',
              justifyContent: 'center'
            }}>
              <button
                onClick={() => window.location.href = '/'}
                style={{
                  padding: '12px 24px',
                  border: '2px solid #d1d5db',
                  background: 'white',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: '#374151',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.background = '#f9fafb';
                  e.currentTarget.style.borderColor = '#9ca3af';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.background = 'white';
                  e.currentTarget.style.borderColor = '#d1d5db';
                }}
              >
                🏠 Ir al Inicio
              </button>
              <button
                onClick={() => window.location.reload()}
                style={{
                  padding: '12px 24px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #3b82f6 0%, #1d4ed8 100%)',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontSize: '14px',
                  fontWeight: '600',
                  color: 'white',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.currentTarget.style.boxShadow = '0 8px 16px rgba(30, 58, 138, 0.3)';
                }}
                onMouseOut={(e) => {
                  e.currentTarget.style.boxShadow = 'none';
                }}
              >
                🔄 Reintentar
              </button>
            </div>
          </div>
        </div>

        <style>{`
          @keyframes pulse {
            0%, 100% { opacity: 1; }
            50% { opacity: 0.7; }
          }
        `}</style>
      </body>
    </html>
  );
}
