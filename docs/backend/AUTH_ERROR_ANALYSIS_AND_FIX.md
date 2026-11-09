# 🔐 JWT_SESSION_ERROR: Análisis Detallado y Solución

## ❌ PROBLEMA: "decryption operation failed"

### Error Observado
```
[next-auth][error][JWT_SESSION_ERROR] 
"decryption operation failed" {}
```

Este error ocurre en `getServerSession(authOptions)` cuando NextAuth intenta desencriptar un token JWT.

---

## 🔍 ANÁLISIS QUIRÚRGICO DEL PROBLEMA

### 1. ROOT CAUSE - Raíz del Problema

**NEXTAUTH_SECRET es la clave maestra para desencriptar tokens JWT.**

Sin él configurado correctamente:
- ❌ NextAuth usa un default fallback
- ❌ Cada reinicio del servidor puede usar un secret diferente
- ❌ Los tokens JWT anteriores no pueden ser desencriptados
- ❌ Usuarios autenticados reciben: "decryption operation failed"

### 2. POR QUÉ SUCEDE AHORA

#### Situación en web-seller:
```typescript
// auth-options.ts (web-seller)
jwt: {
  secret: process.env.NEXTAUTH_SECRET 
    || 'development-secret-key-change-in-production', // ← FALLBACK INSEGURO
},
```

**Escenario del error:**
1. Usuario hace login → Token creado con secret X
2. Navegador guarda el token en cookie
3. Servidor se reinicia
4. Usuario intenta acceder a una página
5. `getServerSession()` intenta desencriptar con secret Y (diferente)
6. ❌ Error: "decryption operation failed"

#### Diferencia entre aplicaciones:
```typescript
// web-seller
secret: 'development-secret-key-change-in-production'

// web-admin
secret: 'ayg-sales-secret-key-2026'
```

**¡Son diferentes!** Si compartieran cookies, fallaría.

### 3. IMPACTO

**Afectado:**
- ✅ web-seller (error reportado)
- ✅ web-admin (mismo riesgo)

**Cuándo ocurre:**
- ⏰ Reinicio del servidor de desarrollo
- ⏰ Redeploy en producción
- ⏰ Cambio de NEXTAUTH_SECRET
- ⏰ Tokens expirado + clock skew

### 4. POR QUÉ NO SE DETECTÓ ANTES

1. En desarrollo, el navegador limpia cookies frecuentemente
2. El token tenía `maxAge: 24h` pero no se testó correctamente
3. El error solo ocurre en:
   - Primer acceso después de reinicio
   - Tokens viejos después de redeploy
   - Cookies persistentes entre sesiones

---

## ✅ SOLUCIONES IMPLEMENTADAS

### Solución 1: NEXTAUTH_SECRET Configurado Correctamente

**Paso 1: Generar secretos fuertes para cada app**

```bash
# Generar secreto para web-seller (linux/mac)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Resultado: abc123...

# Generar secreto para web-admin (linux/mac)
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
# Resultado: def456...
```

**Paso 2: Agregar a .env.local de cada aplicación**

```env
# web-seller/.env.local
NEXTAUTH_SECRET=abc123def456...xyz (32 caracteres hexadecimales)
NEXTAUTH_URL=http://localhost:3022

# web-admin/.env.local
NEXTAUTH_SECRET=def456ghi789...uvw (32 caracteres hexadecimales)
NEXTAUTH_URL=http://localhost:3021
```

### Solución 2: Validación en Runtime

**Verificar que NEXTAUTH_SECRET está configurado:**

```typescript
// lib/auth/validate-auth-config.ts
export function validateAuthConfig() {
  const secret = process.env.NEXTAUTH_SECRET;
  
  if (!secret || secret === 'development-secret-key-change-in-production') {
    console.warn(
      '[AUTH WARNING] NEXTAUTH_SECRET not configured properly! ' +
      'This will cause "decryption operation failed" errors. ' +
      'Set NEXTAUTH_SECRET in .env.local with a strong random string.'
    );
    
    if (process.env.NODE_ENV === 'production') {
      throw new Error(
        'NEXTAUTH_SECRET must be configured in production! ' +
        'Run: node -e "console.log(require(\'crypto\').randomBytes(32).toString(\'hex\'))"'
      );
    }
  }
  
  return secret;
}
```

### Solución 3: Mejorar Manejo de Errores

**Crear error handler específico para JWT errors:**

```typescript
// lib/auth/handle-jwt-error.ts
export function handleJWTError(error: unknown) {
  const errorMessage = String(error).toLowerCase();
  
  if (errorMessage.includes('decryption operation failed')) {
    console.error(
      '[JWT ERROR] Failed to decrypt session. ' +
      'This usually means:\n' +
      '1. NEXTAUTH_SECRET is not configured\n' +
      '2. NEXTAUTH_SECRET changed after token was created\n' +
      '3. Token is corrupted or tampered\n' +
      'Solution: Check .env.local has NEXTAUTH_SECRET set correctly'
    );
    return null;
  }
  
  if (errorMessage.includes('jwt')) {
    console.error('[JWT ERROR]', error);
    return null;
  }
  
  throw error;
}
```

### Solución 4: Mejorar getSession() con Mejor Manejo de Errores

```typescript
// lib/auth/get-session.ts (MEJORADO)
import { getServerSession } from 'next-auth/next';
import { authOptions } from './auth-options';
import { handleJWTError } from './handle-jwt-error';

export async function getSession() {
  try {
    const session = await getServerSession(authOptions);
    return session;
  } catch (error) {
    // Log specific error details
    console.error('[Auth] getSession failed:', {
      error,
      type: error instanceof Error ? error.name : typeof error,
      message: error instanceof Error ? error.message : String(error),
    });
    
    // Handle JWT-specific errors
    return handleJWTError(error);
  }
}
```

### Solución 5: Mejorar auth-options.ts

```typescript
// lib/auth/auth-options.ts (MEJORADO)
export const authOptions: NextAuthOptions = {
  // ... providers ...
  
  session: {
    strategy: 'jwt',
    maxAge: 24 * 60 * 60, // 24 hours
  },
  jwt: {
    // CRITICAL: NEXTAUTH_SECRET must be set!
    secret: process.env.NEXTAUTH_SECRET,
    maxAge: 24 * 60 * 60,
  },
  secret: process.env.NEXTAUTH_SECRET,
  
  // Log para debugging
  debug: process.env.NODE_ENV === 'development',
};
```

---

## 📋 CHECKLIST DE IMPLEMENTACIÓN

### web-seller

- [ ] Generar NEXTAUTH_SECRET único: `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"`
- [ ] Agregar a `web-seller/.env.local`:
  ```
  NEXTAUTH_SECRET=<generated-secret>
  NEXTAUTH_URL=http://localhost:3022
  ```
- [ ] Verificar `src/lib/auth/auth-options.ts` NO tiene fallback inseguro
- [ ] Crear `src/lib/auth/handle-jwt-error.ts`
- [ ] Actualizar `src/lib/auth/get-session.ts` con mejor error handling
- [ ] Agregar validación en `src/app/layout.tsx` o startup

### web-admin

- [ ] Generar NEXTAUTH_SECRET único (DIFERENTE a web-seller)
- [ ] Agregar a `web-admin/.env.local`:
  ```
  NEXTAUTH_SECRET=<generated-secret>
  NEXTAUTH_URL=http://localhost:3021
  ```
- [ ] Crear `src/lib/auth/get-session.ts` (no existe actualmente)
- [ ] Crear `src/lib/auth/handle-jwt-error.ts`
- [ ] Actualizar `src/lib/auth/auth-options.ts` (remover fallback inseguro)
- [ ] Agregar validación en startup

---

## 🚀 PASOS EXACTOS PARA EJECUTAR

### 1. Generar Secretos
```bash
# Para web-seller
cd /Users/felipe/dev/sales-ayg/web-seller
node -e "console.log('NEXTAUTH_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
# Output: NEXTAUTH_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6

# Para web-admin
cd /Users/felipe/dev/sales-ayg/web-admin
node -e "console.log('NEXTAUTH_SECRET=' + require('crypto').randomBytes(32).toString('hex'))"
# Output: NEXTAUTH_SECRET=z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2h1g0f9e8d7c6
```

### 2. Configurar .env.local en web-seller
```bash
# web-seller/.env.local
NEXT_PUBLIC_API_URL=http://localhost:3020
NEXTAUTH_URL=http://localhost:3022
NEXTAUTH_SECRET=a1b2c3d4e5f6g7h8i9j0k1l2m3n4o5p6q7r8s9t0u1v2w3x4y5z6
BACKEND_API_URL=http://localhost:3020
```

### 3. Configurar .env.local en web-admin
```bash
# web-admin/.env.local
NEXT_PUBLIC_API_URL=http://localhost:3020
NEXTAUTH_URL=http://localhost:3021
NEXTAUTH_SECRET=z9y8x7w6v5u4t3s2r1q0p9o8n7m6l5k4j3i2h1g0f9e8d7c6
BACKEND_API_URL=http://localhost:3020
```

### 4. Limpiar cookies del navegador
```
Chrome DevTools → Application → Cookies → Delete all
o
Presionar: Ctrl+Shift+Delete (limpiar datos de navegación)
```

### 5. Reiniciar servidores
```bash
# Terminal 1 (backend)
cd /Users/felipe/dev/sales-ayg/backend
npm run start:dev

# Terminal 2 (web-seller)
cd /Users/felipe/dev/sales-ayg/web-seller
npm run dev

# Terminal 3 (web-admin)
cd /Users/felipe/dev/sales-ayg/web-admin
npm run dev
```

### 6. Probar
- [ ] Login en web-seller: `http://localhost:3022`
- [ ] Login en web-admin: `http://localhost:3021`
- [ ] Refrescar página (F5) - debe mantener sesión
- [ ] Reinicar Next.js server sin limpiar cookies - debe funcionar
- [ ] Verificar consola sin errores JWT

---

## 🛡️ CHECKLIST DE PRODUCCIÓN

Para cuando despliegues a producción:

- [ ] NEXTAUTH_SECRET generado con `openssl rand -hex 32`
- [ ] Guardado en sistema de secretos (AWS Secrets Manager, Vercel Secrets, etc)
- [ ] NEXTAUTH_URL actualizado al dominio real
- [ ] NEXTAUTH_URL incluye protocolo (https:// o http://)
- [ ] No hay fallbacks inseguro en auth-options.ts
- [ ] Base de datos de sesiones configurada (si es necesario)
- [ ] Certificados HTTPS válidos
- [ ] CORS configurado correctamente
- [ ] Rate limiting en endpoint /api/auth/*

---

## 🔧 ARCHIVOS A MODIFICAR

```
web-seller/
├── .env.local (CREAR - con NEXTAUTH_SECRET)
├── src/lib/auth/
│   ├── auth-options.ts (ELIMINAR fallback inseguro)
│   ├── handle-jwt-error.ts (CREAR)
│   └── get-session.ts (CREAR)

web-admin/
├── .env.local (CREAR - con NEXTAUTH_SECRET diferente)
├── src/lib/auth/
│   ├── auth-options.ts (ELIMINAR fallback inseguro)
│   ├── handle-jwt-error.ts (CREAR)
│   └── get-session.ts (CREAR)
```

---

## 📚 REFERENCIAS

- NextAuth Docs: https://next-auth.js.org/configuration/options#secret
- JWT Error: https://next-auth.js.org/errors#jwt_session_error
- Environment Variables: https://next-auth.js.org/configuration/options#secret

---

## ⚠️ IMPORTANTE

**NUNCA:**
- ❌ Commitear NEXTAUTH_SECRET en git
- ❌ Usar el mismo secret en múltiples aplicaciones
- ❌ Usar secrets débiles o genéricos
- ❌ Exponer NEXTAUTH_SECRET públicamente

**SIEMPRE:**
- ✅ Generar con `crypto.randomBytes(32).toString('hex')`
- ✅ Mantener en .env.local (gitignored)
- ✅ Usar ≥32 caracteres hexadecimales
- ✅ Único por aplicación y por entorno
- ✅ Guardar en sistema seguro (CI/CD, cloud secrets manager)

---

**Este documento debe compartirse con todo el equipo de desarrollo.**

**Última actualización:** 8 de abril de 2026