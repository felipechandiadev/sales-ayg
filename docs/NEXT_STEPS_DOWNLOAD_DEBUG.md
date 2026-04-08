# ✅ Próximos Pasos para Diagnosticar Error de Descarga

## 🎯 Lo que Acabo de Hacer

Reescribí completamente `ViewSaleOrderMediaDialog.tsx` con:

✅ **20+ console.log/error** con emojis  
✅ **Nested try-catch** para cada operación (fetch, JSON parse, blob)  
✅ **Error inspection** profunda (type, keys, stack, instanceof)  
✅ **HTTP status mapping** (401, 403, 404, 500)  
✅ **Dos flujos** (Cloudflare URL + Binary download)  

---

## 🚀 Para Ver el Nuevo Behavior

### Opción 1: Dev Build (Recomendado)

```bash
cd /Users/felipe/dev/sales-ayg/web-admin
npm run dev
```

Luego:
1. Abre http://localhost:3000
2. Ve a **Notas de Venta**
3. Busca una fila con archivos (📎 button)
4. Click en 📎
5. Click en **Descargar**
6. **Abre F12 → Console**
7. Copia los logs desde ⬇️ hasta ❌

### Opción 2: Build Estático (Si quieres producción)

```bash
cd /Users/felipe/dev/sales-ayg/web-admin
npm run build
npm run start
```

Luego mismo proceso que arriba.

---

## 📝 Qué Compartir Cuando Intentes

Por favor copia-pega en tu respuesta:

### 1️⃣ Status del Backend

```bash
# En otra terminal
cd /Users/felipe/dev/sales-ayg/backend
npm run start:dev
```

¿Está corriendo? ✅ / ❌

### 2️⃣ Console Logs (F12)

Copia TODOS los logs que empiezan con `[ViewSaleOrderMediaDialog]`  
Desde la primera línea ⬇️ hasta la última ❌

### 3️⃣ Network Tab

1. Abre DevTools → Network
2. Filtra por `/media/download`
3. Intenta descargar
4. Click en la request
5. Copia el **Status** y **Response**

### 4️⃣ Contexto

- ¿Estás logeado en web-admin? (ícono usuario visible)
- ¿El archivo se subió en web-seller?
- ¿Backend está corriendo?
- ¿Usas Cloudflare o Local storage? (ver .env)

---

## 🔍 Lo Que Espero Ver

**Mejor Caso (Éxito):**
```
[ViewSaleOrderMediaDialog] ⬇️ Downloading file: {id: '123-abc', fileName: 'documento.pdf', url: 'http://localhost:3020/media/download/123-abc'}
[ViewSaleOrderMediaDialog] 📡 Download response: {status: 200, statusText: 'OK', contentType: 'application/json', contentLength: '200'}
[ViewSaleOrderMediaDialog] ☁️ Received Cloudflare URL: {url: 'https://pub-...', fileName: 'documento.pdf', size: 2048}
[ViewSaleOrderMediaDialog] ✅ File opened in new tab
```
✅ Archivo descarga perfectamente

**Problema: No Autenticado (401)**
```
[ViewSaleOrderMediaDialog] ⬇️ Downloading file: ...
[ViewSaleOrderMediaDialog] 📡 Download response: {status: 401, statusText: 'Unauthorized', ...}
[ViewSaleOrderMediaDialog] ❌ Download failed: {status: 401, statusText: 'Unauthorized', error: 'No estás autenticado...'}
[ViewSaleOrderMediaDialog] ❌ Download error caught: Error: No estás autenticado...
```
👉 **Solución:** Re-inicia sesión en web-admin

**Problema: Archivo No Encontrado (404)**
```
[ViewSaleOrderMediaDialog] ⬇️ Downloading file: ...
[ViewSaleOrderMediaDialog] 📡 Download response: {status: 404, statusText: 'Not Found', ...}
[ViewSaleOrderMediaDialog] ❌ Download failed: {status: 404, statusText: 'Not Found', error: 'El archivo no existe...'}
```
👉 **Solución:** Archivo se perdió, intenta subir de nuevo

**Problema: Error del Servidor (500)**
```
[ViewSaleOrderMediaDialog] ⬇️ Downloading file: ...
[ViewSaleOrderMediaDialog] 📡 Download response: {status: 500, statusText: 'Internal Server Error', ...}
[ViewSaleOrderMediaDialog] ❌ Download failed: ...
```
👉 **Solución:** Revisa logs del backend

**Problema: Network Error**
```
[ViewSaleOrderMediaDialog] ⬇️ Downloading file: ...
[ViewSaleOrderMediaDialog] ❌ Fetch failed: TypeError: Failed to fetch
[ViewSaleOrderMediaDialog] ❌ Download error caught: Error: No se pudo conectar al servidor...
```
👉 **Solución:** Backend no está corriendo

---

## 📋 Checklist Antes de Probar

- [ ] Backend corriendo: `npm run start:dev` en /backend
- [ ] Web-admin terminal limpia
- [ ] DevTools abierto: F12
- [ ] Console tab seleccionado (no Network, no Elements)
- [ ] Estás logeado (ícono usuario visible)
- [ ] El archivo está en la lista (mediaCount > 0 en fila)

---

## ⏱️ Timeline

1. **Ahora:** Hice cambios a ViewSaleOrderMediaDialog.tsx
2. **Próximo:** Compila automáticamente (Turbopack)
3. **Luego:** Intenta descargar
4. **Ojalá:** Verás logs específicos en console
5. **Final:** Compartimos logs y diagnosticamos

---

## 🆘 Si Algo Sale Mal

- Browser no recarga → Hard refresh: **Cmd+Shift+R** (Mac) o **Ctrl+Shift+F5** (Windows)
- Terminal muestra errores → Copiar/pegar errores aquí
- No ves logs nuevos → Check que estás en archivo correcto `/web-admin/src/features/sales/components/ViewSaleOrderMediaDialog.tsx`

---

## 💬 Próximo Mensaje

Por favor comparte:
1. ¿Backend está corriendo? ✅/❌
2. ¿Web-admin compilo bien? ✅/❌
3. Los logs de console (desde ⬇️ hasta ❌)
