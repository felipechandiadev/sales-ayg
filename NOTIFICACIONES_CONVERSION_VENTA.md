# 📬 Flujo Completo de Notificaciones - Conversión de Nota de Venta

## 🎯 Objetivo

Cuando un **administrador en web-admin** convierte una Nota de Venta (NV-XXXXXX) a Venta Confirmada, el **vendedor en web-seller** recibe una **notificación en tiempo real** que le informa que su nota fue transformada en una venta efectiva.

---

## 🔄 Flujo Completo - Paso a Paso

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              1. ADMIN CONVIERTE NOTA                             │
│                          (web-admin → backend)                                   │
└──────────────────────────────────┬────────────────────────────────────────────────┘
                                   │
                                   ↓
        ┌────────────────────────────────────────┐
        │ ConvertToSaleDialog.tsx                │
        │ - Ingresa Folio: FAC-2026-001234      │
        │ - Sube archivo (PDF/imagen)           │
        │ - Clickea "Procesar Venta"            │
        └────────────────────────────────┬───────┘
                                   │
                                   ↓
        ┌────────────────────────────────────────┐
        │ convertSaleNoteToSaleAction            │
        │ 1) POST /media/upload                 │
        │    → Retorna invoiceFileId            │
        │ 2) POST /transactions/quotations/{id}/ │
        │    convert-to-sale                    │
        │    Body: {invoiceFolio, documentUrl,  │
        │           userId}                     │
        └────────────────────────────────┬───────┘
                                   │
                                   ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              2. BACKEND PROCESA                                  │
│                  (transaction.controller.ts)                                     │
└──────────────────────────────────┬────────────────────────────────────────────────┘
                                   │
                                   ↓
        ┌────────────────────────────────────────┐
        │ TransactionController.convertQuestion │
        │ ToSale(@Param, @Body)                  │
        │ ✓ Valida input (folio, documentUrl)   │
        │ ✓ Llama transactionService.convert..  │
        │   QuotationToSale()                  │
        └────────────────────────────────┬───────┘
                                   │
                                   ↓
┌─────────────────────────────────────────────────────────────────────────────────┐
│                    3. SERVICIO CONVIERTE Y EMITE EVENTO                         │
│              (ConvertQuotationToSaleService.execute())                          │
└──────────────────────────────────┬────────────────────────────────────────────────┘
                                   │
       ┌───────────────────────────┼───────────────────────────┐
       │                           │                           │
       ↓                           ↓                           ↓
   ┌─────────┐              ┌──────────────┐           ┌──────────────┐
   │ Lock    │              │ Validate     │           │ Generate     │
   │ Quotation│             │ Status       │           │ Document #   │
   └─────────┘              │ PENDING/OPEN │           │ VTA-000123   │
                            └──────────────┘           └──────────────┘
       │
       ├───→ Create SALE (confirmed)
       ├───→ Create DebtCommitment
       ├───→ Create Ledger entries (contabilidad)
       ├───→ Mark Quotation as ARCHIVED
       │
       └───→ EMITIR EVENTO 'sale.confirmed'
                    ↓
        ┌───────────────────────────────┐
        │ this.eventEmitter.emit(       │
        │   'sale.confirmed',           │
        │   {                           │
        │     userId: '...',            │
        │     saleId: '...',            │
        │     documentNumber: 'VTA-...', │
        │     customerName: '...',      │
        │     amount: 5000,             │
        │     originalDocumentNumber:   │
        │     'NV-063986'               │
        │   }                           │
        │ )                             │
        └───────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                              4. LISTENER RECIBE EVENTO                           │
│                   (SaleConfirmedListener.handleSaleConfirmed)                   │
└──────────────────────────────────┬────────────────────────────────────────────────┘
                                   │
                                   ↓
        ┌────────────────────────────────────────┐
        │ SaleConfirmedListener                  │
        │ @OnEvent('sale.confirmed')            │
        │                                        │
        │ Recibe payload del evento             │
        └────────────────────────────────┬───────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
                    ↓                             ↓
        ┌─────────────────────────┐      ┌──────────────────────┐
        │ PASO 1: Crear BD         │      │ PASO 2: WebSocket    │
        │                          │      │                      │
        │ notificationService.     │      │ notificationGateway. │
        │ create({                 │      │ sendNotificationTo   │
        │   userId: '...',         │      │ User(userId, notif)  │
        │   type: 'TRANSACTION_    │      │ ↓                    │
        │   CONFIRMED',            │      │ Emite evento         │
        │   title: '✅ Venta...',  │      │ 'notification:new'   │
        │   message: 'Tu nota...',  │      │ a socket.io room     │
        │   priority: 'HIGH'       │      │ user:{userId}        │
        │ })                       │      │                      │
        │ ↓                        │      └──────────────────────┘
        │ Saved to DB              │             │
        │ Notification entity      │             └──────┐
        └──────────────┬───────────┘                    │
                       │                                │
                       └────────────┬───────────────────┘
                                   │
                                   ↓
            ┌──────────────────────────────────────┐
            │ PASO 3: Actualizar contador          │
            │                                      │
            │ notificationGateway.broadcast        │
            │ NotificationCount(userId)            │
            │ ↓                                    │
            │ Emite evento                         │
            │ 'notifications:unread-count'         │
            │ { unreadCount: N }                   │
            └──────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                         5. WEB-SELLER RECIBE EN TIEMPO REAL                     │
│                            (useNotificationsSocket hook)                        │
└──────────────────────────────────┬────────────────────────────────────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
                    ↓                             ↓
        ┌─────────────────────────┐      ┌──────────────────────┐
        │ notification:new Event  │      │ Badge Update         │
        │                          │      │                      │
        │ WebSocket recibe:        │      │ unreadCount: +1      │
        │ {                        │      │ Badge rojo: 1        │
        │   notification: {        │      │ Punto verde: ✅      │
        │     id: '...',           │      │ Conectado            │
        │     title: '✅ Venta...' │      │                      │
        │     message: 'Tu nota... │      │                      │
        │     priority: 'HIGH',    │      │                      │
        │     createdAt: '...'     │      │                      │
        │   }                      │      │                      │
        │ }                        │      │                      │
        │                          │      │                      │
        │ setState() actualiza:    │      │                      │
        │ ✅ Aparece en lista      │      │                      │
        │ ✅ Notificación flotante │      │                      │
        └─────────────────────────┘      └──────────────────────┘

┌─────────────────────────────────────────────────────────────────────────────────┐
│                              6. UI ACTUALIZA                                    │
│                          (NotificationToasts +                                  │
│                           NotificationBadge +                                   │
│                           Página /notificaciones)                               │
└──────────────────────────────────┬────────────────────────────────────────────────┘
                                   │
                    ┌──────────────┴──────────────┐
                    │                             │
                    ↓                             ↓
        ┌─────────────────────────┐      ┌──────────────────────┐
        │ Notificación Flotante   │      │ Header Badge         │
        │                          │      │                      │
        │ ┌─────────────────────┐  │      │ 🔔 [1]              │
        │ │ ✅ Venta Confirmada │  │      │ 🟢                   │
        │ │                      │  │      └──────────────────────┘
        │ │ Tu nota NV-063986    │  │             │
        │ │ se transformó en...  │  │             ↓
        │ │                      │  │      ┌──────────────────────┐
        │ │ Hace 1 segundo       │  │      │ Lista /notificaciones│
        │ └─────────────────────┘  │      │                      │
        │                          │      │ 📬 Notificaciones(1) │
        │ Auto-desaparece en 5seg  │      │ ✅ Venta Confirmada │
        │                          │      │ Tu nota NV-063986... │
        │                          │      │ Ahora, Marcar leída  │
        └─────────────────────────┘      └──────────────────────┘
```

---

## 📊 Estados de la Notificación

### En Base de Datos (PostgreSQL)

```sql
-- Una vez creada por SaleConfirmedListener
SELECT * FROM notifications 
WHERE id = 'notification-uuid'
AND "userId" = 'seller-uuid';

-- Resultado
{
  "id": "notification-uuid",
  "userId": "seller-uuid",
  "type": "TRANSACTION_CONFIRMED",
  "title": "✅ Venta Confirmada",
  "message": "Tu nota de venta NV-063986...",
  "priority": "HIGH",
  "isRead": false,
  "createdAt": "2026-04-07T12:34:56.789Z",
  "metadata": {
    "saleId": "sale-uuid",
    "documentNumber": "VTA-000123",
    "originalDocumentNumber": "NV-063986",
    "customerName": "Almacén Mercado del Pueblo 26",
    "amount": 3008
  }
}
```

### En Frontend (React State)

```typescript
// State en useNotificationsSocket hook
{
  notifications: [
    {
      id: "notification-uuid",
      title: "✅ Venta Confirmada",
      message: "Tu nota de venta NV-063986...",
      priority: "HIGH",
      isRead: false,
      createdAt: "2026-04-07T12:34:56.789Z",
      metadata: { ... }
    },
    // ... más notificaciones
  ],
  unreadCount: 1,
  isConnected: true,
  isLoading: false,
  error: null
}
```

---

## 🔗 Archivos Involucrados

| Archivo | Rol | Acción |
|---------|-----|--------|
| `web-admin/src/features/sales/actions/convert-sale-note-to-sale.action.ts` | Server Action | Envía POST a backend |
| `backend/src/modules/transaction/presentation/transaction.controller.ts` | Controlador | Valida input, delega a servicio |
| `backend/src/modules/transaction/application/convert-quotation-to-sale.service.ts` | Servicio | Convierte nota + Emite evento |
| `backend/src/modules/notification/application/listeners/sale-confirmed.listener.ts` | Listener | Recibe evento, crea notificación, envía WebSocket |
| `backend/src/modules/notification/presentation/notification.gateway.ts` | Gateway WebSocket | Emite eventos en tiempo real |
| `web-seller/src/features/notifications/hooks/useNotificationsSocket.ts` | Hook React | Recibe eventos WebSocket, actualiza state |
| `web-seller/src/features/notifications/components/NotificationToasts.tsx` | Componente | Muestra notificación flotante |
| `web-seller/src/shared/components/Header.tsx` | Componente | Muestra badge con contador |

---

## 📢 Eventos Emitidos

### 1. Backend → Backend (NestJS EventEmitter)

```typescript
eventEmitter.emit('sale.confirmed', {
  userId: 'seller-uuid',
  saleId: 'sale-uuid',
  documentNumber: 'VTA-000123',
  customerName: 'Cliente',
  amount: 3008,
  originalDocumentNumber: 'NV-063986'
})
```

### 2. Backend → Frontend (Socket.IO WebSocket)

```javascript
// Emitido por NotificationGateway
socket.to('user:seller-uuid').emit('notification:new', {
  notification: {
    id: '...',
    type: 'TRANSACTION_CONFIRMED',
    title: '✅ Venta Confirmada',
    message: 'Tu nota...',
    priority: 'HIGH',
    isRead: false,
    channels: { web: true, mobile: false, email: false },
    createdAt: '2026-04-07T12:34:56.789Z',
    metadata: { ... }
  }
})

// Contador de no leídas
socket.to('user:seller-uuid').emit('notifications:unread-count', {
  unreadCount: 1
})
```

---

## 🧪 Test Manual

### 1. Preparar Ambiente

```bash
# Terminal 1: Backend
cd /backend && npm run start:dev

# Terminal 2: web-admin
cd /web-admin && npm run dev

# Terminal 3: web-seller
cd /web-seller && npm run dev
```

### 2. Abrir web-seller

1. Ir a http://localhost:3021
2. Inicia sesión como vendedor
3. Abre F12 → Console
4. Busca: `[Notifications WebSocket] Conectado al servidor`

### 3. Convertir Nota en web-admin

1. Ir a http://localhost:3000 (web-admin)
2. Inicia sesión como admin
3. Sales → Sale Notes
4. Busca una nota ejemplo "NV-063986"
5. Clickea botón "✓" (convert)
6. Ingresa:
   - Folio: FAC-2026-001234
   - Archivo: cualquier PDF/imagen
7. Clickea "Procesar Venta"

### 4. Verificar en web-seller

En la ventana de web-seller deberías ver:

```
✅ [Notifications WebSocket] Nueva notificación: {
  notification: { ... }
}

✅ Badge en header: 🔔 [1]

✅ Notificación flotante en esquina superior
```

---

## 🚀 Logs para Debugging

### Backend

```
[ConvertQuotationToSaleService] [execute] Iniciando conversión...
[ConvertQuotationToSaleService] [execute] Conversión completada exitosamente

[SaleConfirmedListener] [handleSaleConfirmed] Procesando evento...
[SaleConfirmedListener] [handleSaleConfirmed] Notificación guardada en BD
[SaleConfirmedListener] [handleSaleConfirmed] Notificación enviada por WebSocket
[SaleConfirmedListener] [handleSaleConfirmed] Contador de no leídas actualizado
```

### Frontend (F12 → Console)

```
[Notifications Hook] Conectando a WebSocket...
[Notifications WebSocket] Conectado al servidor

[Notifications WebSocket] Nueva notificación: {
  notification: { id: '...', title: '✅ Venta Confirmada', ... }
}

[Notifications WebSocket] Actualizar count no leídas: 1
```

---

## ⚡ Puntos Críticos

1. **Listener debe estar registrado:** ✅ `SaleConfirmedListener` en `notification.module.ts`
2. **Gateway debe ser inyectable:** ✅ Exportado en módulo
3. **WebSocket debe estar conectado:** ✅ Vendedor conectado en web-seller
4. **Evento debe ser emitido:** ✅ En `ConvertQuotationToSaleService.execute()`
5. **DTO debe ser válido:** ✅ Todos los campos requeridos

---

## 🔍 Si No Funciona

1. **Revisa logs del backend:**
   - Busca `[SaleConfirmedListener]`
   - Busca `[ConvertQuotationToSaleService]`

2. **Revisa logs del frontend:**
   - F12 → Console
   - Busca `[Notifications`

3. **Verifica WebSocket conectado:**
   - web-seller debe mostrar punto verde 🟢 en header

4. **Verifica BD:**
   ```sql
   SELECT * FROM notifications 
   ORDER BY "createdAt" DESC LIMIT 1;
   ```

5. **Verifica evento fue emitido:**
   - Backend debe logear: `[ConvertQuotationToSaleService] [execute] Conversión completada exitosamente`
