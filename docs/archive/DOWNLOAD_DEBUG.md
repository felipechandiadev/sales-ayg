# Diagnóstico: Error Vacío en Descarga de Archivos

## ❌ Error Actual
```
[ViewSaleOrderMediaDialog] Download failed: {}
```

## ✅ Cambios Realizados

He mejorado el error handling completamente:

1. **Mejor logging** - Símbolos emoji para seguir el flujo
   - ⬇️ Iniciando descarga
   - 📡 Respuesta recibida
   - ☁️ Cloudflare URL recibida
   - 💾 Descargando archivo binario
   - ✅ Éxito
   - ❌ Error

2. **Captura completa de errores** - Ahora muestra:
   - Status HTTP
   - Status Text
   - Detalles del error JSON o texto
   - Stack trace

3. **Mensajes amigables** - Errores traducidos:
   - 401 → "No estás autenticado. Por favor inicia sesión nuevamente."
   - 403 → "No tienes permisos para descargar este archivo."
   - 404 → "El archivo no existe."
   - 500 → "Error en el servidor. Intenta más tarde."

4. **Manejo de múltiples tipos de contenido** - No solo JSON/binary

## 🔍 Pasos para Diagnosticar

### 1️⃣ Prepárate para ver los logs
```
Abre: Developer Tools (F12)
Ve a: Console tab
```

### 2️⃣ Intenta descargar un archivo
```
En web-admin:
- Ve a Notas de Venta
- Click en 📎 (adjuntos)
- Selecciona un archivo
- Click Descargar
```

### 3️⃣ Observa los logs detallados

**Si ves:**
```
⬇️ Downloading file: {id: '...', fileName: '...', url: 'http://localhost:3020/media/download/...'}
📡 Download response: {status: 401, statusText: 'Unauthorized', ...}
❌ Download failed: HTTP 401
```
→ **Problema: JWT Token No Presente**

---

**Si ves:**
```
⬇️ Downloading file: {...}
📡 Download response: {status: 404, statusText: 'Not Found', ...}
❌ Download failed: HTTP 404
```
→ **Problema: Archivo No Existe en BD**

---

**Si ves:**
```
⬇️ Downloading file: {...}
📡 Download response: {status: 200, contentType: 'application/json', ...}
☁️ Received Cloudflare URL: {url: 'https://pub-...', ...}
✅ File opened in new tab
```
→ **✅ ÉXITO - Cloudflare (Abre en nueva tab)**

---

**Si ves:**
```
⬇️ Downloading file: {...}
📡 Download response: {status: 200, contentType: 'application/pdf', ...}
💾 Downloading binary file: archivo.pdf
✅ File downloaded successfully
```
→ **✅ ÉXITO - Local (Descarga blob)**

---

## 🛠️ Soluciones Según Error

### Si Error 401 (Unauthorized)

**Causa:** Token JWT no está siendo enviado

**Soluciones:**
1. Verifica que estés logeado en web-admin
2. Abre DevTools → Application → Cookies
3. Busca cookies relacionadas con NextAuth (ej. `next-auth.session-token`)
4. Si no está, inicia sesión nuevamente

```bash
# En terminal de browser console:
document.cookie
# Debería mostrar cookies con token
```

### Si Error 404 (Not Found)

**Causa:** El media no existe en BD

**Soluciones:**
1. Verifica que el archivo se subió correctamente en web-seller
2. Usa DevTools → Network tab:
   - Busca POST `/media/upload`
   - Verifica que devuelve `{id: '...', fileName: ...}`
3. Ve a web-admin y recarga la página (F5)
4. Comprueba que el `mediaCount` sea > 0

### Si Error 500 (Server Error)

**Causa:** Error en backend

**Soluciones:**
1. Revisa terminal del backend para ver error específico
2. Reinicia backend: `cd backend && npm run start:dev`
3. Comprueba que Cloudflare está configurado correctamente (si usas R2)

### Si No Hay Respuesta (Timeout/Network)

**Causa:** Backend no está corriendo o endpoints no accesibles

**Soluciones:**
```bash
# Verifica que backend está activo
curl http://localhost:3020/media/health

# Si falla, inicia backend
cd backend
npm run start:dev
```

---

## 📝 Checklist de Validación

Antes de descargar, verifica:

- [ ] Backend está corriendo (`npm run start:dev` en /backend)
- [ ] Estás logeado en web-admin (ícono de usuario visible)
- [ ] El archivo se subió en web-seller (viste confirmación)
- [ ] La nota de venta muestra `mediaCount > 0` en el datagrid
- [ ] El botón 📎 está habilitado en la fila

---

## 🔗 URLs Importantes

```
Backend API: http://localhost:3020
Media Endpoint: http://localhost:3020/media/download/{id}
Health Check: http://localhost:3020/media/health
Cloudflare Public: https://pub-5ebfb00e2816441a8e34c1ccc36e6195.r2.dev
```

---

## 📊 Información para Compartir

Si el problema persiste, comparte:

1. **Console logs completos** (copia desde ⬇️ hasta ❌)
2. **Network tab** → POST `/media/upload` response
3. **Network tab** → GET `/media/download/...` response
4. **Backend logs** cuando se intenta descargar
5. **¿Usas Cloudflare o Local Storage?** (verificar .env)

---

## ✅ Próximos Pasos

1. Rebuild frontend: `npm run build` o espera que recompile
2. Intenta descargar archivo
3. Observa logs mejorados en console
4. Comparte lo que ves
