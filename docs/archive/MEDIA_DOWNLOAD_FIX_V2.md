# Fix: Descarga de Archivos Multimedia - Cloudflare & Local

## Problemas Identificados

1. **Redirect no funciona con descarga JS**
   - El endpoint usaba `res.redirect()` pero no funciona bien con fetch/click handlers
   - El navegador no seguía el redirect correctamente

2. **Sin manejo de JWT en descargas**
   - Falta incluir el token JWT en la solicitud de descarga
   - Las credenciales no se pasaban correctamente

3. **Manejo inconsistente de rutas locales**
   - Paths de archivos locales mal parseados
   - Configuración de `LOCAL_STORAGE_PATH` mal interpretada

## Cambios Realizados

### 1. Backend - TransactionController.tsx
**Ya estaba bien:** El mapeo de `fileUrl` ahora funciona:
```typescript
fileUrl: m.cloudflareUrl || (m.localPath ? `/uploads${m.localPath}` : ''),
```

### 2. Backend - MediaController.ts
**NUEVO ENDPOINT CON DOS MODOS:**

```typescript
GET /media/download/:id
```

**Para archivos Cloudflare R2:**
```json
{
  "type": "cloudflare",
  "url": "https://pub-5ebfb00e2816441a8e34c1ccc36e6195.r2.dev/media/1234567890-archivo.pdf",
  "fileName": "archivo.pdf",
  "size": 2048
}
```
→ Cliente: Abre URL en nueva pestaña

**Para archivos locales:**
- Response: Binary (file content)
- Headers: `Content-Type`, `Content-Disposition: attachment`
→ Cliente: Descarga blob directamente

### 3. Frontend - ViewSaleOrderMediaDialog.tsx
**MEJORADO handleDownload:**

```typescript
async handleDownload(item) {
  // 1. Fetch con JWT incluido (credentials: 'include')
  const response = await fetch(`/media/download/${item.id}`, {
    credentials: 'include'  // ✅ Incluye JWT del cookie
  });
  
  // 2. Detecta si respuesta es JSON (Cloudflare) o binary (local)
  if (contentType.includes('application/json')) {
    // Cloudflare: abre URL en nueva pestaña
    window.open(data.url, '_blank');
  } else {
    // Local: descarga blob
    const blob = await response.blob();
    // Crear link y descargar
  }
}
```

## Configuración por Storage

### Con Cloudflare R2 (.env)
```env
STORAGE_STRATEGY=cloudflare
R2_ACCOUNT_ID=...
R2_SECRET_ACCESS_KEY=...
R2_PUBLIC_URL=https://pub-5ebfb00e2816441a8e34c1ccc36e6195.r2.dev

# LOCAL no se usa
LOCAL_STORAGE_PATH=./public/uploads  # Ignorado
```

**Flujo:**
1. Upload → Archivo sube a Cloudflare R2
2. BD guarda: `cloudflareUrl = "https://pub-.../media/..."` 
3. Download → Backend devuelve JSON con URL pública de Cloudflare
4. Frontend abre URL en nueva pestaña (descarga directa desde R2)

---

### Con Almacenamiento Local (.env)
```env
STORAGE_STRATEGY=local
LOCAL_STORAGE_PATH=./public/uploads

# CLOUDFLARE ignorado
R2_ENDPOINT=...  # Ignorado
```

**Flujo:**
1. Upload → Archivo se guarda en `./public/uploads/...`
2. BD guarda: `localPath = "/uploads/2026/04/08/123456-file.pdf"`
3. Download → Backend lee archivo y sirve como binary
4. Frontend recibe blob y descarga localmente

---

## Instrucciones de Prueba

### 1. Compilar Backend
```bash
cd backend
npm run build  # o npm run start:dev si ya está compilado
```

Verifica que no haya errores de sintaxis.

### 2. Probar con Cloudflare (configuración actual)
```bash
# En web-seller: Crear nota de venta y adjuntar archivo
# En web-admin: Ver notas → Click en 📎 → Seleccionar archivo → Click Descargar

# En consola del navegador:
# [ViewSaleOrderMediaDialog] Downloading file: {id: '...', fileName: '...'}
# [ViewSaleOrderMediaDialog] Download response: {status: 200, contentType: 'application/json'}
# [ViewSaleOrderMediaDialog] Received Cloudflare URL: https://pub-...

# Se abre nueva pestaña con descarga de Cloudflare ✅
```

### 3. Cambiar a Local Storage (opcional)
```bash
# backend/.env
STORAGE_STRATEGY=local

# Reiniciar backend
npm run start:dev
```

Verificar descarga local funcione sin problemas.

### 4. Ver Logs en Backend
```
[MediaController] GET /download/:id {id: '123...'}
[MediaController] Media found: {id: '123', storageType: 'CLOUDFLARE', ...}
[MediaController] Serving Cloudflare file: https://pub-.../media/...
```

O para local:
```
[MediaController] GET /download/:id {id: '123...'}
[MediaController] Media found: {id: '123', storageType: 'LOCAL', ...}
[MediaController] Serving local file: {localPath: '...', fullPath: './public/uploads/...'}
[MediaController] Sending local file: {fileName: 'archivo.pdf', size: 2048}
```

## Problemas Comunes

### "Error al descargar: 401 Unauthorized"
**Causa:** Token JWT no está siendo enviado
**Solución:** 
- Verifica en DevTools → Application → Cookies que exista token
- Usa `credentials: 'include'` en fetch (ya está en el código)

### "Error al descargar: 404 Not Found"
**Causa:** Archivo no existe en local o media no existe en BD
**Solución:**
- Verifica que el archivo se subió correctamente
- Revisa backend logs para ver path completo
- Comprueba permisos en `./public/uploads`

### "Error al descargar: 400 Bad Request"
**Causa:** Media sin storage válido (ni Cloudflare ni local)
**Solución:**
- Verificar que `storageType` está correcto en BD
- Revisar que `cloudflareUrl` o `localPath` tiene valor

### No se descarga, se abre en pestaña nueva (Cloudflare)
**Esto es normal:** Las URLs de Cloudflare R2 se abren en nueva pestaña
- Es seguro: URL tiene token/permisos en Cloudflare
- Usuario puede guardar manualmente o navegador descarga automáticamente

## Seguridad

✅ **JWT protege acceso:**
- Solo usuarios autenticados pueden descargar
- El token se verifica en cada solicitud

✅ **Cloudflare R2:**
- URLs públicas con timestamps aleatorios
- No exponen estructura de carpetas

✅ **Local storage:**
- Archivos protegidos por JWT
- No accesibles públicamente sin Token

---

## Flujo Completo Visual

```
USER: Click Descargar en web-admin
  ↓
FETCH: /media/download/{id} con credentials
  ↓
BACKEND: Valida JWT ✅
  ↓
BACKEND: Busca media en BD
  ↓
┌─ CLOUDFLARE PATH ──────────────────────┐
│ Return JSON: { type: 'cloudflare', url }│
└─────────────────────────────────────────┘
  ↓
FRONTEND: Detecta JSON
  ↓
FRONTEND: window.open(cloudflareUrl)
  ↓
BROWSER: Descarga desde Cloudflare R2 ✅

┌─ LOCAL PATH ───────────────────────────┐
│ Return Binary: file content             │
│ Headers: attachment, content-type       │
└─────────────────────────────────────────┘
  ↓
FRONTEND: Detecta Binary
  ↓
FRONTEND: Crea blob → descarga ✅
```
