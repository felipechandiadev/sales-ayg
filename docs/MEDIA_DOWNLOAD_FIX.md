# Fix: Media Upload & Download para Notas de Venta

## Problemas Identificados

1. **FileUrl mal mapeado**: El controlador estaba usando `m.fileUrl` pero la entidad Media no tiene esa propiedad - tiene `cloudflareUrl` y `localPath`
2. **Falta endpoint de descarga**: Los archivos locales no tenían una ruta para ser descargados
3. **Desajuste de rutas**: LocalStorageService guardaba en `./storage/media` pero el endpoint estático de NestJS estaba configurado en `./public`

## Cambios Realizados

### 1. Backend - TransactionController.ts
**Archivo:** `/backend/src/modules/transaction/presentation/transaction.controller.ts`

✅ **Corregido mapeo de fileUrl:**
```typescript
// ANTES (incorrecto)
fileUrl: m.fileUrl,

// DESPUÉS (correcto)
fileUrl: m.cloudflareUrl || (m.localPath ? `/uploads${m.localPath}` : ''),
```

✅ **Corregido fileSize:**
```typescript
// ANTES
fileSize: m.fileSize,  // ❌ Media no tiene esta propiedad

// DESPUÉS
fileSize: m.size,  // ✅ Campo correcto
```

### 2. Backend - MediaController.ts
**Archivo:** `/backend/src/modules/media/presentation/media.controller.ts`

✅ **Nuevo endpoint de descarga seguro:**
```typescript
@Get('download/:id')
@UseGuards(JwtAuthGuard)  // Requiere autenticación
async downloadMedia(@Param('id') id: string, @Res() res: Response)
```

**Características:**
- 🔒 Autenticación JWT requerida
- 📤 Maneja archivos de Cloudflare R2 (redirige al URL)
- 💾 Maneja archivos locales (sirve desde `./storage/media`)
- 📝 Headers correctos de descarga (Content-Disposition, Content-Type, Content-Length)

### 3. Frontend - ViewSaleOrderMediaDialog.tsx
**Archivo:** `/web-admin/src/features/sales/components/ViewSaleOrderMediaDialog.tsx`

✅ **Actualizado handleDownload para usar endpoint de descarga:**
```typescript
const downloadUrl = `${backendUrl}/media/download/${item.id}`;
```

## Instrucciones para Probar

### 1. Detener y reiniciar el backend
```bash
cd /Users/felipe/dev/sales-ayg/backend
npm run start:dev
```

Espera estos logs:
```
✅ Server listening on http://localhost:3020
✅ WebSocket server available at ws://localhost:3020
[TransactionController] GET sale-orders - Raw data from service: ...
```

### 2. Verificar salud del sistema
```bash
# Verificar backend está activo
curl http://localhost:3020/media/health

# Respuesta esperada:
{"status":"ok","service":"media","timestamp":"2025-04-08T..."}
```

### 3. Probar carga de archivos
- Acceder a web-seller: `http://localhost:3000/nueva-venta`
- Crear nueva nota de venta
- Adjuntar archivo
- Esperar confirmación de subida

### 4. Verificar visualización en web-admin
- Acceder a web-admin: `http://localhost:3020` (¿o es otro puerto?)
- Ir a "Notas de Venta" (Sales > Sale Notes)
- Ver que aparece el ícono de adjunto 📎
- Click en el ícono para abrir modal
- Verificar que aparece la lista de archivos
- Hacer click en un archivo para previsualizarlo
- Click en "Descargar" para descargar

### 5. Verificar logs en backend
Cuando descargues un archivo, deberías ver en el backend:
```
[MediaController] GET /download/abc-123-def {id: 'abc-123-def'}
[MediaController] Serving local file: {
  localPath: '/storage/media/2026/04/08/123456-test.pdf',
  fullPath: './storage/media/2026/04/08/123456-test.pdf',
  exists: true
}
```

## Flujo Completo Ahora

### Carga (Web-Seller)
```
1. Usuario selecciona archivo en nueva-venta
2. Hook useCreateNotaVenta sube a /media/upload
3. Backend guarda en Cloudflare R2 o ./storage/media/
4. Retorna mediaId
5. Hook crea nota de venta con mediaIds
```

### Visualización/Descarga (Web-Admin)
```
1. Usuario ve lista de notas de venta
2. Click en ícono 📎 para ver archivos
3. Se abre ViewSaleOrderMediaDialog
4. Modal muestra:
   - Lista de archivos (izquierda)
   - Previsualización (derecha)
   - Botón descargar
5. Click en archivo para previsualizarlo
6. Click en "Descargar" usa endpoint /media/download/:id
7. Backend verifica autenticación JWT
8. Sirve archivo (redirige Cloudflare o vuelca local)
```

## Notas Importantes

⚠️ **Almacenamiento local**
- Archivos se guardan en: `./storage/media/{año}/{mes}/{día}/{timestamp}-{nombre}`
- Se sirven a través de: `/media/download/{id}`
- NO son públicos (requieren JWT)

✅ **Cloudflare R2**
- Si está configurado, se usa en lugar de local
- URLs públicas (no requireren JWT)
- Más rápido y escalable

🔒 **Seguridad**
- El endpoint `/media/download/:id` requiere JWT
- Los archivos están asociados a entidades (sale-order, product, etc.)
- Validación de acceso (próxima mejora)

## Si Algo Falla

### Error: "Error al cargar la imagen"
- Verifica que el archivo se subió correctamente
- Revisa backend logs para ver dónde se guardó
- Comprueba que el path existe en disco

### Error: "No URL disponible para descargar"
- Asegúrate que el archivo tiene `fileUrl` correctamente mapeado
- Verifica que el media tiene `cloudflareUrl` o `localPath`

### Error: "Archivo no encontrado" (404 en descarga)
- Comprueba que el archivo existe en `./storage/media/...`
- Verifica permisos de lectura del directorio
- Revisa que el path está correcto en base de datos

## Próximas Mejoras

- [ ] Vista previa de PDF en el navegador (iframe)
- [ ] Validación de acceso a archivos (solo propietario puede ver)
- [ ] Interfaz de progreso de descarga
- [ ] Soporte para más tipos de archivo
- [ ] Eliminación de archivos con soft delete
