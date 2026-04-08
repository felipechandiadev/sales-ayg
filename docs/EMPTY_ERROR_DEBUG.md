# Diagnóstico: Error Vacío {} en Descarga

## 📋 El Problema
```
[ViewSaleOrderMediaDialog] ❌ Download failed: {}
```
El error que llega es un objeto completamente vacío.

---

## 🔍 Cómo Diagnosticar

### Paso 1: Abre Developer Tools
```
F12 o Right Click → Inspect → Console
```

### Paso 2: Intenta descargar un archivo
```
1. Ve a web-admin → Notas de Venta
2. Click en 📎 (adjuntos)
3. Selecciona un archivo
4. Click en "Descargar"
```

### Paso 3: BUSCA ESTOS LOGS (en orden aparecen):

#### Primera línea que debería ver:
```
[ViewSaleOrderMediaDialog] ⬇️ Downloading file: {id: '...', fileName: '...', url: 'http://localhost:3020/media/download/...'}
```

**Si esto NO aparece:**
- ❌ El `item.id` es undefined/null
- ✅ Solución: Revisa que el archivo tiene ID en la BD

---

#### Segunda línea:
```
[ViewSaleOrderMediaDialog] 📡 Download response: {status: 200, statusText: 'OK', contentType: 'application/json', contentLength: '200'}
```

**Si NO aparece:**
- ❌ El fetch está fallando completamente
- ✅ Busca este error en logs:
  ```
  [ViewSaleOrderMediaDialog] ❌ Fetch failed: ...
  ```

**Si aparece error diferente (401, 404, 500):**
- Salta al paso "Ver logs completos" abajo

---

#### Tercera línea (una de estas):
```
[ViewSaleOrderMediaDialog] ☁️ Received Cloudflare URL: {url: 'https://pub-...', fileName: '...', size: 2048}
```
**o**
```
[ViewSaleOrderMediaDialog] 💾 Downloading binary file: {fileName: '...', contentType: 'application/pdf', size: '2048'}
```

**Si aparece:**
- ✅ Casi funciona, ve a paso "Error al generar blob" abajo

**Si NO aparece:**
- ❌ Hay error parsando la respuesta
- ✅ Busca:
  ```
  [ViewSaleOrderMediaDialog] ❌ Failed to parse JSON response:
  [ViewSaleOrderMediaDialog] ❌ Failed to download blob:
  [ViewSaleOrderMediaDialog] ⚠️ Unexpected content-type:
  ```

---

#### Línea final:
```
[ViewSaleOrderMediaDialog] ✅ File opened in new tab
[ViewSaleOrderMediaDialog] ✅ File downloaded successfully
```

**Si ves uno de estos: ✅ ÉXITO**

**Si ves:**
```
[ViewSaleOrderMediaDialog] ❌ Download error caught: {}
[ViewSaleOrderMediaDialog] ❌ Error type: object
```

**Entonces es un error vacío - salta al paso de abajo**

---

## 🛠️ Solucionar Error Vacío {}

Si ves `❌ Download error caught: {}`, busca JUSTO ENCIMA en los logs:

### Escenario A: Error en blob creation
```
[ViewSaleOrderMediaDialog] 📦 Blob created: {size: 0, type: ''}
```
**Causa:** Respuesta está vacía  
**Solución:** Verifica que hay contenido en el archivo

---

### Escenario B: Error al crear ObjectURL
```
[ViewSaleOrderMediaDialog] 💾 Downloading binary file: ...
[ViewSaleOrderMediaDialog] ❌ Failed to download blob: DOMException: ...
```
**Causa:** Problema con createObjectURL (memoria, permisos)  
**Solución:** Reinicia navegador, intenta con archivo más pequeño

---

### Escenario C: Error sin mensaje previo
Si SOLO ves:
```
[ViewSaleOrderMediaDialog] ❌ Download error caught: {}
```

Sin logs previos, probablemente:
- ❌ El error ocurre ANTES del try-catch
- ❌ 401 Unauthorized (no hay JWT)

**Soluciones:**
1. Abre DevTools → Network tab
2. Busca POST `/media/upload` (anterior descarga)
3. Verifica Status Code: ¿Está 200?
4. Busca GET `/media/download/{id}`
5. Verifica Status Code: ¿Es 401, 404, o 200?

**Si es 401:**
- No estás autenticado
- Re-inicia sesión
- Intenta de nuevo

---

## 🔗 Network Tab Debugging

Si los logs de TypeScript no ayudan:

1. **Abre DevTools**
2. **Ve a Network tab**
3. **Filtra para `/media/download`**
4. **Click en la request**
5. **Ve a Response tab**

### Qué ver:

**Si respuesta es JSON:**
```json
{
  "type": "cloudflare",
  "url": "https://pub-.../media/...",
  "fileName": "archivo.pdf",
  "size": 2048
}
```
✅ CORRECTO - Problema está en frontend

**Si respuesta es error HTML:**
```html
<!DOCTYPE html>
<html><head><title>401 Unauthorized</title>...
```
❌ No autenticado - Re-inicia sesión

**Si respuesta está vacía:**
```
(empty)
```
❌ Backend devuelve sin contenido - Revisa backend logs

---

## 📊 Contexto Extra en Logs

Mi mejoría también agrega:

```
[ViewSaleOrderMediaDialog] ❌ Error type: object
[ViewSaleOrderMediaDialog] ❌ Is Error instance: false
[ViewSaleOrderMediaDialog] ❌ Error keys: []
```

Esto te dice:
- `Error type: object` → Es un objeto
- `Is Error instance: false` → NO es instancia de Error()
- `Error keys: []` → Array vacío (por eso ves {})

**Esto significa:** Se está lanzando un error vacío en algún lugar

---

## ✅ Checklist Antes de Probar

- [ ] Backend está corriendo: `npm run start:dev` en /backend
- [ ] Estás logeado en web-admin (ícono usuario visible)
- [ ] DevTools Console está abierta (F12)
- [ ] El archivo se subió en web-seller (viste confirmación)
- [ ] web-admin recargada (F5) después de cargar archivo
- [ ] El botón 📎 está HABILITADO (no gris) en la fila de la nota

---

## 📝 Para Reportar Si No Funciona

Comparte:

1. **Logs completos** desde ⬇️ hasta ❌ (copia-pega todo)
2. **Network tab**:
   - Status y Response del GET `/media/download/{id}`
   - Request Headers (para ver Authorization)
3. **¿Qué storage usas?** (Cloudflare o Local - ver .env)
4. **¿Estás logeado?** (ícono usuario visible en web-admin)

---

## 🚀 Próximos Pasos

1. **Espera compilación** (Turbopack recompila automáticamente)
2. **Intenta descargar** 
3. **Copia TODOS los logs** de console
4. **Comparte para diagnóstico**

El error ahora será MÁS CLARO porque he agregado logging en cada paso 💚
