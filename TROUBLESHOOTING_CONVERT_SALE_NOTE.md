# 🔧 Troubleshooting - "An unexpected response was received from the server"

## Error: Conversión de Nota de Venta Fallida

Cuando intentas convertir una Nota de Venta (NV-XXXXXX) a Venta Confirmada en web-admin y ves el mensaje:
```
❌ An unexpected response was received from the server.
```

Esta guía te ayudará a identificar y resolver el problema.

---

## 🔍 PASO 1: Revisar los Logs

### En la Consola del Navegador (F12 → Console)

Busca logs con `[convertSaleNoteToSaleAction]`:

```
[convertSaleNoteToSaleAction] Iniciando upload de factura: { ... }
[convertSaleNoteToSaleAction] Error en /media/upload: { status: 500, statusText: "Internal Server Error" }
[convertSaleNoteToSaleAction] Error response body: "..."
```

**Tipos de errores esperados:**

```javascript
// Error 1: Upload falla
[convertSaleNoteToSaleAction] Error en /media/upload:
{ status: 404, statusText: "Not Found" }

// Error 2: Conversión falla
[convertSaleNoteToSaleAction] Error en /convert-to-sale:
{ status: 400, statusText: "Bad Request" }

// Error 3: Excepción no manejada
[convertSaleNoteToSaleAction] Excepción no manejada:
{
  error: "...",
  type: "TypeError"
}
```

### En los Logs del Backend

```bash
# Terminal donde corre `npm run start:dev`
cd backend && npm run start:dev

# Busca logs con ConvertQuotationToSaleService
[ConvertQuotationToSaleService] [execute] Iniciando conversión de nota de venta
[ConvertQuotationToSaleService] [execute] Nota de venta no encontrada (lock)
[ConvertQuotationToSaleService] [execute] Conversión completada exitosamente
```

---

## 🐛 PROBLEMAS COMUNES Y SOLUCIONES

### Problema 1: "Error al subir la factura"

**Síntomas:**
- El archivo PDF/imagen no sube
- Error en `/media/upload`

**Causas:**
1. El archivo es demasiado grande (máximo 5MB)
2. El archivo no es PDF, PNG o JPG
3. El backend no tiene carpeta para guardar archivos
4. Problema de permisos en el servidor

**Solución:**

```bash
# 1. Verificar que el backend esté corriendo
curl http://localhost:3020/media/upload -X POST
# Debería retornar error 405 (Method Not Allowed) pero confirma que el endpoint existe

# 2. Probar con un archivo válido
# - JPG/PNG máximo 5MB
# - Reducir tamaño si es necesario:
#   - En Mac: `sips -Z 1000 archivo.jpg -o archivo-resized.jpg`

# 3. Verificar logs del backend
# Busca: [MediaController] o [MediaService]
```

### Problema 2: "Error al convertir la nota de venta"

**Síntomas:**
- El archivo se sube OK
- Falla al convertir (POST /transactions/quotations/{id}/convert-to-sale)

**Causas posibles:**

```
┌─ Nota NO existe (404)
├─ Nota ya fue convertida (400)
├─ Nota tiene estado inválido (400)
│  └─ Estado debe ser: PENDING o OPEN (no ARCHIVED, VOID, etc)
└─ Base de datos offline
```

**Solución:**

1. **Verificar que la nota existe:**
```bash
# Ir a web-admin → Sales → Sale Notes
# Confirmar que NV-XXXXXX aparece en la lista
# Si no aparece → fue eliminada o no existe
```

2. **Verificar estado de la nota:**
```bash
# En backend, querear directamente:
SELECT id, documentNumber, status, type FROM transactions 
WHERE documentNumber = 'NV-063986';

# Estado debe ser: 'PENDING' o 'OPEN'
# Si es 'ARCHIVED' → ya fue convertida
# Si es 'VOID' → fue cancelada
```

3. **Verificar datos requeridos:**
```bash
# Los campos requeridos en la nota:
- customerId (cliente)
- amount (monto)
- metadata (items y detalles)

# Verificar que NO sean NULL:
SELECT id, "customerId", amount, metadata 
FROM transactions 
WHERE id = 'nota-id';
```

### Problema 3: "Error parsing response"

**Síntomas:**
- La acción parece funcionar
- Pero luego falla al parsear la respuesta

**Causas:**
- El backend retorna HTML en lugar de JSON
- Hay un error 500 en el backend

**Solución:**

```bash
# En el navegador (F12 → Console)
# Ejecutar manualmente:
const token = 'tu-token-jwt';
const response = await fetch(
  'http://localhost:3020/transactions/quotations/nota-id/convert-to-sale',
  {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      invoiceFolio: 'FAC-2026-001234',
      documentUrl: 'archivo-id',
      userId: 'user-uuid',
    }),
  }
);
const data = await response.json();
console.log('Response:', data);
console.log('Status:', response.status, response.statusText);
```

---

## 📊 CHECKLIST DE VALIDACIÓN

Antes de intentar convertir, asegúrate de:

- [ ] **Backend está corriendo:**
  ```bash
  curl http://localhost:3020/health
  # Debería retornar 200 OK
  ```

- [ ] **Nota de venta existe:**
  - Va a web-admin → Sales → Sale Notes
  - La ves en la lista
  - No tiene estado ARCHIVED

- [ ] **El archivo es válido:**
  - Máximo 5MB
  - Es PDF, JPG o PNG
  - Tiene contenido (no está vacío)

- [ ] **JWT token es válido:**
  - Abre F12 → Application → Cookies
  - Busca `next-auth.session-token`
  - Si no existe → necesitas reloguearte

- [ ] **Base de datos está conectada:**
  ```bash
  # En logs del backend NO deberías ver:
  # Error: Could not acquire database lock
  # FATAL error reading file
  # Database connection failed
  ```

---

## 🚀 DEBUGGING PROFUNDO

### Habilitar más logging

1. **En backend**, editar `src/modules/transaction/application/convert-quotation-to-sale.service.ts`:

```typescript
// Ya está habilitado, añade más según necesites
this.logger.debug('[execute] Debug info', { ... });
```

2. **En web-admin**, los logs ya están detallados en `convertSaleNoteToSaleAction`

3. **Ver todos los logs** en una terminal dedicada:

```bash
cd backend
npm run start:dev 2>&1 | grep -E "ConvertQuotationToSale|TransactionController|error|Error|ERROR"
```

### Probar manualmente en Postman/curl

```bash
# 1. Obtener token JWT
export TOKEN="eyJhbGci..."  # Tu JWT token

# 2. Probar conversión directamente
curl -X POST \
  http://localhost:3020/transactions/quotations/nota-uuid/convert-to-sale \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "invoiceFolio": "FAC-2026-001234",
    "documentUrl": "media-file-id",
    "userId": "'$USER_ID'"
  }' 

# Ver respuesta JSON completa
```

---

## 💾 Datos para Investigación

Cuando reportes este error, por favor incluye:

1. **Logs del navegador** (F12 → Console)
   - Copiar todo desde `[convertSaleNoteToSaleAction]`

2. **Logs del backend** (terminal npm run start:dev)
   - Logs relacionados a `ConvertQuotationToSale`

3. **Información del documento**
   - Número de nota: NV-XXXXXX
   - Cliente: Nombre o ID
   - Monto: $XXX
   - Archivo que intentaste subir: nombre y tamaño

4. **Datos técnicos**
   - ¿Qué versión de Node.js? `node -v`
   - ¿Qué navegador? Chrome, Safari, Firefox
   - ¿Qué sistema operativo? Mac, Windows, Linux

---

## 🔗 Flujo Completo Documentado

```
1. Usuario abre web-admin/Sales/Sale Notes
   ↓
2. Busca nota de venta (NV-063986)
   ↓
3. Clickea botón "✓" (convert)
   ↓
4. Modal pide:
   - Folio de Factura: FAC-2026-001234
   - Archivo: documento.pdf (≤5MB)
   ↓
5. Fronted (convertSaleNoteToSaleAction):
   a) POST /media/upload ← sube archivo
      └─ Retorna: { data: { id: "archivo-uuid" } }
   
   b) POST /transactions/quotations/{id}/convert-to-sale
      ├─ Body: { invoiceFolio, documentUrl, userId }
      └─ Retorna: { success: true, saleId, message, timestamp }
   ↓
6. Backend (Transaction Controller):
   - Valida parámetros
   - Llama ConvertQuotationToSaleService.execute()
   ↓
7. Backend (ConvertQuotationToSaleService):
   a) Busca nota (LOCK)
   b) Valida tipo QUOTATION/SALE_ORDER
   c) Valida estado PENDING/OPEN
   d) Genera documentNumber único (VTA-000001)
   e) Crea Sale CONFIRMED
   f) Crea DebtCommitments
   g) Crea Ledger entries (contabilidad)
   h) Marca nota como ARCHIVED
   i) Emite evento 'sale.confirmed'
   ↓
8. Listener recibe evento → crea notificación
   ↓
9. Frontend muestra success modal
   ↓
10. Tabla se recarga automáticamente
```

---

## 📞 Si Aún No Funciona

1. Verificar que ambos servidores corran:
   ```bash
   # Terminal 1: Backend
   cd backend && npm run start:dev
   
   # Terminal 2: Admin
   cd web-admin && npm run dev
   ```

2. Revisar logs completos (sin filtros):
   ```bash
   npm run start:dev
   # Copiar TODO lo que aparezca cuando intentes convertir
   ```

3. Crear issue con todo el contexto anterior

---

## ✅ Cuando Funcione Correctamente

Deberías ver:
- ✅ Notificación exitosa: "Nota de venta convertida a venta confirmada exitosamente"
- ✅ Tabla se recarga
- ✅ Nota original desaparece de "Sale Notes"
- ✅ Venta confirmada aparece en "Sales"
- ✅ En backend: Log `[execute] Conversión completada exitosamente`
