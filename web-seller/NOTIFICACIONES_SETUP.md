# 🔔 Guía de Notificaciones en Web Seller

## ✅ Implementación Completada

El sistema de notificaciones en tiempo real está **100% operativo**. El WebSocket se conecta automáticamente cuando el vendedor inicia sesión y **permanece activo en todo momento**, sin importar en qué página esté.

---

## 🚀 Características

- ✅ **WebSocket Global**: Conexión persistente en todo momento
- ✅ **Notificaciones Flotantes**: Aparecen automáticamente cuando llegan
- ✅ **Badge de Contador**: Muestra en tiempo real cuántas notificaciones no leídas hay
- ✅ **Indicador de Conexión**: Punto verde/amarillo en el bell del header
- ✅ **Fallback a API**: Si WebSocket cae, usa API REST automáticamente
- ✅ **Reconexión Automática**: Reintenta cada 1-5 segundos hasta 5 intentos

---

## 📱 Cómo Usar

### **1. Acceder a Notificaciones desde Cualquier Componente**

```typescript
'use client';

import { useNotifications } from '@/features/notifications';

export function MyComponent() {
  const { notifications, unreadCount, isConnected, markAsRead } = useNotifications();

  return (
    <div>
      <p>No leídas: {unreadCount}</p>
      <p>Conectado: {isConnected ? '✅' : '⏳'}</p>
      
      {notifications.map(notif => (
        <div key={notif.id}>
          <h3>{notif.title}</h3>
          <p>{notif.message}</p>
          <button onClick={() => markAsRead(notif.id)}>Marcar como leído</button>
        </div>
      ))}
    </div>
  );
}
```

### **2. El Badge en el Header (Ya Implementado)**

El header muestra automáticamente:
- 🔴 Badge rojo con el contador de no leídas
- 🟢 Punto verde si está conectado
- 🟡 Punto amarillo parpadeante si está reconectando

### **3. Las Notificaciones Flotantes (Ya Implementado)**

Se muestran automáticamente en la esquina superior izquierda cuando llega una notificación nueva.

---

## 🔄 Flujo de Datos

```
Backend (Envía notificación)
    ↓
NotificationGateway (WebSocket)
    ↓
web-seller (Socket.io client)
    ↓
NotificationProvider (Contexto global)
    ↓
useNotifications() (Cualquier componente puede acceder)
    ↓
Header Badge (Muestra contador)
NotificationToasts (Mostrar flotante)
Página de notificaciones
```

---

## 🛠️ Detalles Técnicos

### **Archivos Creados:**

1. `/src/features/notifications/context/NotificationContext.tsx` - Contexto React
2. `/src/features/notifications/context/NotificationProvider.tsx` - Provider global
3. `/src/features/notifications/context/useNotifications.ts` - Hook para consumir
4. `/src/features/notifications/components/NotificationBadge.tsx` - Badge independiente
5. `/src/features/notifications/components/NotificationToasts.tsx` - Toasts flotantes
6. `/src/features/notifications/index.ts` - Exportaciones limpias

### **Archivos Modificados:**

1. `/src/providers/index.tsx` - Agregado NotificationProvider
2. `/src/app/(main)/layout.tsx` - Agregado NotificationToasts
3. `/src/shared/components/Header.tsx` - Usa hook global + indicador de conexión
4. `/src/app/(main)/notificaciones/page.tsx` - Usa hook global en lugar del local

---

## 🔐 Autenticación WebSocket

El WebSocket se conecta con:
- **Token JWT**: Del session de NextAuth
- **Namespace**: `/notifications`
- **URL Backend**: `http://localhost:3020`

El backend valida el token y verifica que el usuario existe antes de mantener la conexión.

---

## 📝 Tipos de Notificaciones

```typescript
enum NotificationType {
  TRANSACTION_CONFIRMED = 'transaction_confirmed',
  PAYMENT_APPROVED = 'payment_approved',
  PAYMENT_REJECTED = 'payment_rejected',
  CUSTOMER_BLOCKED = 'customer_blocked',
  CUSTOMER_UNBLOCKED = 'customer_unblocked',
  ORDER_SHIPPED = 'order_shipped',
  ORDER_DELIVERED = 'order_delivered',
  ORDER_CANCELLED = 'order_cancelled',
  INVOICE_GENERATED = 'invoice_generated',
  INVOICE_OVERDUE = 'invoice_overdue',
  LOW_STOCK_ALERT = 'low_stock_alert',
  NEW_CUSTOMER = 'new_customer',
  USER_REGISTERED = 'user_registered',
  SELLER_REGISTERED = 'seller_registered',
  SYSTEM_ALERT = 'system_alert',
}
```

---

## 🐛 Testear el Sistema

### **Desde Backend (NestJS CLI):**

```bash
# Enviar notificación a un vendedor específico (userId)
npm run start:dev

# En otro terminal, conectar como vendedor:
# El WebSocket debe conectarse automáticamente
```

### **Desde el Frontend:**

1. Abre web-seller en http://localhost:3021
2. Inicia sesión como vendedor
3. Abre la consola (F12)
4. Deberías ver:
   ```
   [Notifications Hook] Conectando a WebSocket...
   [Notifications WebSocket] Conectado al servidor
   ```
5. Envía una notificación desde el backend → Deberías verla flotar en la pantalla

---

## 🚨 Troubleshooting

### **El WebSocket no conecta**

```
❌ [WebSocket] Connection attempt without token
❌ [WebSocket] Connection auth failed: invalid token
```

**Solución:**
- Verifica que `NEXT_PUBLIC_API_URL` en `.env.local` sea correcto
- Verifica que el JWT en la sesión sea válido
- Verifica que el backend esté corriendo en puerto 3020

### **Las notificaciones no se muestran**

**Solución:**
- Abre la consola y busca logs de `[Notifications WebSocket]`
- Verifica que el `NotificationProvider` esté en los Providers globales
- Verifica que el backend esté enviando notificaciones correctamente

### **El punto del header está en amarillo (reconectando)**

Está normal, significa que la conexión se cayó y está intentando reconectar automáticamente. Después de algunos segundos debe ponerse verde.

---

## 📊 Monitoreo

### **Logs Disponibles:**

```typescript
[Notifications Hook] Conectando a WebSocket...
[Notifications Hook] Error loading initial notifications: ...
[Notifications WebSocket] Conectado al servidor
[Notifications WebSocket] Nueva notificación: {...}
[Notifications WebSocket] Desconectado del servidor
[Notifications WebSocket] Actualizar count no leídas: 5
[Notifications WebSocket] Error: ...
```

Todos estos logs aparecen en la consola del navegador (F12 → Console).

---

## 🎯 Próximos Pasos

1. **Agregar sonido**: Reproducir sonido cuando llega notificación
2. **Agregar notificaciones push**: Si el app está minimizado
3. **Agregar acciones en notificaciones**: Click para ir a la página relacionada
4. **Historial**: Guardar todas las notificaciones (no solo no leídas)

---

## 💡 Notas Importantes

- El WebSocket se desconecta automáticamente cuando el usuario cierra sesión
- Si el usuario navega a una página sin sesión válida, el WebSocket se desconecta
- El backend CORS debe permitir el origen del web-seller
- La conexión usa `socket.io` que soporta fallback a polling HTTP si WebSocket no es disponible
