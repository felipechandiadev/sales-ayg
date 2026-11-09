# 🔍 ANÁLISIS DEL PROBLEMA DE AUTENTICACIÓN

## El Problema
- **Síntoma**: "Se pierde la sesión cada cierto rato", WebSocket se desconecta, app admin se bota
- **Causa Raíz**: Conflicto en la duración de tokens de autenticación

---

## 🔴 ARQUITECTURA ACTUAL (DEFECTUOSA)

### Backend (NestJS)
- **Token JWT**: `expiresIn: '24h'`
- **Ubicación**: `backend/src/modules/auth/auth.module.ts:41`
- **Validación**: `jwt.strategy.ts` - Cuando token expira, `jwtService.verify()` falla

### Frontend (NextAuth)
- **Sesión maxAge**: `24 * 60 * 60 = 86400 segundos = 24h`
- **JWT maxAge**: `24 * 60 * 60 = 86400 segundos = 24h`
- **Ubicación**: `web-admin/src/lib/auth/auth-options.ts`

### WebSocket (NotificationGateway)
- **Validación**: `this.jwtService.verify(token)` en handleConnection
- **Problema**: Si token expiró → excepción → desconecta cliente

---

## ⚠️ EL CONFLICTO

```
Timeline:
t=0h     - User logs in
t=0h     - NextAuth sesión creada (expira en 24h)
t=0h     - JWT token creado (expira en 24h)

t=12h    - Token JWT sigue válido
t=12h    - Sesión NextAuth sigue viva

t=23h    - Token JWT expira (o muy próximo)
t=23h    - Sesión NextAuth aún viva (1h restante)

→ User intenta conectar WebSocket
→ Token JWT ya expirado
→ jwtService.verify() FALLA
→ WebSocket desconecta
→ Pero sesión NextAuth sigue viva (confusión UI)
```

### ¿Por qué ocurre "cada cierto rato"?
- No es exactamente a las 24h
- Es cuando el token JWT expira
- Puede ser que expiren con milisegundos de diferencia
- O que los servidores tengan clock skew (diferencia de tiempo)

---

## ❌ NO HAY REFRESH TOKEN

Búsqueda realizada: **No existe mecanismo de refresh token en el backend**

Esto significa:
- ❌ Una vez que el token expira, no hay forma de renovarlo
- ❌ Usuario debe hacer login nuevamente
- ❌ No hay rotación automática de tokens

---

## 🔴 PROBLEMAS SECUNDARIOS

1. **NextAuth confía en token del backend**
   - Sesión NextAuth ≠ Validez del token en backend
   - Usuario puede tener sesión "viva" pero token inválido en backend

2. **Sin coordinación**
   - Backend y Frontend tienen duraciones independientes
   - Pueden expirar en momentos diferentes

3. **WebSocket vulnerable**
   - Usa token directamente sin fallback
   - No hay reintentos automáticos
   - Una desconexión = Session lost

---

## ✅ SOLUCIONES (EN ORDEN DE PRIORIDAD)

### OPCIÓN 1: Reducir duración (RÁPIDO, NO IDEAL)
**Token JWT: 2 horas | Sesión NextAuth: 2 horas**

✅ Ventajas:
- Fácil de implementar
- Evita conflicts de expiración
- Más seguro (tokens expiran más rápido)

❌ Desventajas:
- Usuario debe login cada 2h
- No es enterprise-grade

**Archivos a cambiar:**
- `backend/src/modules/auth/auth.module.ts` - Cambiar `expiresIn: '24h'` → `expiresIn: '2h'`
- `web-admin/src/lib/auth/auth-options.ts` - Cambiar `maxAge: 24 * 60 * 60` → `maxAge: 2 * 60 * 60`
- `web-seller/src/lib/auth/auth-options.ts` - Igual

---

### OPCIÓN 2: Implementar Refresh Token (IDEAL, MÁS TRABAJO)
**Token JWT: 15 min (corto) | Refresh Token: 7 días**

✅ Ventajas:
- Enterprise-grade
- Usuario no necesita login frecuente
- Más seguro (access token es de corta duración)

❌ Desventajas:
- Requiere cambios en backend:
  - Guardar refresh tokens en DB
  - Endpoint POST `/auth/refresh` para renovar
  - Rotación de refresh tokens
- Requiere cambios en NextAuth:
  - Implementar lógica de refresh en jwt callback
  - Manejar refresh token storage

**Archivos a cambiar:**
- Backend: auth.service, auth.controller, entities
- NextAuth: jwt callback logic

---

### OPCIÓN 3: Sincronizar con margen de seguridad (HÍBRIDA)
**Token: 8 horas | Sesión: 12 horas | NextAuth refresh a las 7h**

---

## 📋 MI RECOMENDACIÓN

**Implementar OPCIÓN 1 (reduce duración) como fix inmediato:**
- Cambia `24h` → `2h` en backend y NextAuth
- Esto detiene el problema AHORA
- Usuario puede sesión 2h (aceptable para admin)
- Luego planear OPCIÓN 2 (refresh token) para fase siguiente

---

## 🛠️ ACCIÓN RECOMENDADA

1. ✅ Cambiar duraciones a 2h (this session)
2. ⏳ Documentar necesidad de Refresh Token (para sprint siguiente)
3. ⏳ Cuando tengas más tiempo, implementar Refresh Token

**¿Aprobado? Implemento el fix de 2h ahora.**
