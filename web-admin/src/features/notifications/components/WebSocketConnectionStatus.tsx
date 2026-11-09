'use client';

import { useEffect, useState } from 'react';
import { Wifi, WifiOff, Loader } from 'lucide-react';
import type { Socket } from 'socket.io-client';
import { logger } from '@/shared/utils/logger';

interface WebSocketStatusProps {
  isConnected: boolean;
  socket: Socket | null;
  unreadCount: number;
  error: string | null;
}

/**
 * Componente: Estado de conexión WebSocket
 * Muestra información de conectividad en tiempo real
 */
export function WebSocketConnectionStatus({
  isConnected,
  socket,
  unreadCount,
  error,
}: WebSocketStatusProps) {
  const [lastConnectedAt, setLastConnectedAt] = useState<string | null>(null);
  const [reconnectAttempts, setReconnectAttempts] = useState(0);

  useEffect(() => {
    if (isConnected && !lastConnectedAt) {
      const now = new Date().toLocaleTimeString('es-CL');
      setLastConnectedAt(now);
      logger.debug('[WebSocketStatus] Connected at:', now);
    }
  }, [isConnected, lastConnectedAt]);

  // Escuchar intentos de reconexión
  useEffect(() => {
    if (!socket) return;

    const handleReconnectAttempt = (attemptNumber: number) => {
      logger.debug('[WebSocketStatus] Reconnect attempt:', attemptNumber);
      setReconnectAttempts(attemptNumber);
    };

    socket.on('reconnect_attempt', handleReconnectAttempt);

    return () => {
      socket.off('reconnect_attempt', handleReconnectAttempt);
    };
  }, [socket]);

  // Estado: Conectado
  if (isConnected) {
    return (
      <div className="flex items-center gap-2 text-sm text-success">
        <Wifi className="w-4 h-4 text-success flex-shrink-0" />
        <span className="font-medium">Conectado al Servidor de Notificaciones</span>
      </div>
    );
  }

  // Estado: Reconectando
  if (reconnectAttempts > 0 && !isConnected) {
    return (
      <div className="flex items-center gap-2 text-sm text-warning">
        <Loader className="w-4 h-4 text-warning flex-shrink-0 animate-spin" />
        <span className="font-medium">Reconectando...</span>
      </div>
    );
  }

  // Estado: Desconectado / Error
  return (
    <div className="flex items-center gap-2 text-sm text-error">
      <WifiOff className="w-4 h-4 text-error flex-shrink-0" />
      <span className="font-medium">Desconectado del Servidor</span>
    </div>
  );
}
