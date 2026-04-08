# 📱 Iconos PWA - AyG Vendedor

Esta documentación explica cómo generar los iconos de la aplicación PWA desde el logo.svg.

## 📋 Requisitos

- Node.js 16+
- npm o yarn

## 🚀 Instalación

### 1. Instalar dependencias

```bash
cd web-seller
npm install sharp
```

### 2. Generar iconos

```bash
npm run generate:icons
```

Este comando generará:

**Iconos PNG (en `public/icons/`):**
- `icon-96x96.png` - Iconos pequeños
- `icon-192x192.png` - Icono estándar Android
- `icon-192x192-maskable.png` - Icono maskable Android (bordes dinámicos)
- `icon-512x512.png` - Icono grande Android
- `icon-512x512-maskable.png` - Icono maskable grande
- `apple-touch-icon.png` (180x180) - iPhone/iOS
- `apple-touch-icon-152.png` (152x152) - iPad
- `apple-touch-icon-167.png` (167x167) - iPad Pro

**Otros archivos (en `public/`):**
- `favicon.ico` - Icono navegador
- `browserconfig.xml` - Configuración Windows

## 📦 Archivos configurados

### manifest.json
Define la PWA con:
- Nombre: "AyG - Notas de Venta"
- Color tema: #1976D2
- Iconos para Android y navegadores
- Atajos de acceso rápido

### layout.tsx
Metaetiquetas configuradas:
- iOS: apple-touch-icon, apple-mobile-web-app-capable
- Favicon para navegadores
- Tema color
- Capacidades PWA

## 🎛️ Cómo funciona

### Android
- **Icono estándar**: Muestra el logo con fondo blanco
- **Icono maskable**: Recortado dinámicamente por el SO (útil para iconos circulares, etc.)

### iOS
- **iPhone/iPod Touch**: 180x180px (apple-touch-icon.png)
- **iPad**: 152x152px (apple-touch-icon-152.png)
- **iPad Pro**: 167x167px (apple-touch-icon-167.png)

### Navegadores
- **Chrome/Edge**: 192x192.png y 512x512.png del manifest
- **Safari**: favicon.ico
- **Firefox**: favicon.ico

## 🔧 Personalización

Si necesitas cambiar colores o tamaños:

1. Edita `logo.svg` para cambiar el logo
2. Modifica `scripts/generate-icons.js` para ajustar tamaños o colores
3. Ejecuta `npm run generate:icons` nuevamente

## 📲 Instalar en móvil

### Android Chrome
1. Abre la app en Chrome
2. Menú (⋮) → "Instalar aplicación"
3. Confirma
4. Se instalará con el icono generado

### iOS Safari
1. Abre la app en Safari
2. Compartir (cuadro con flecha) → "Añadir a pantalla de inicio"
3. Confirma
4. Se añadirá con el icono aplica-touch-icon.png

## ✅ Verificación

Para verificar que todo está configurado:

1. En DevTools (F12):
   - Ir a Application → Manifest
   - Verificar que los iconos estén listados
   - Verificar que el color tema sea correcto

2. En offline:
   - Los iconos deben cargar desde el manifest
   - La PWA debe instalarse en el inicio

## 🐛 Troubleshooting

**P: Los iconos no aparecen en la instalación**
- R: Borra el cache de la aplicación y reinstala
- R: Verifica que los PNG existan en `public/icons/`

**P: El icono se ve distorsionado en iOS**
- R: iOS puede cambiar el tamaño automáticamente
- R: Asegúrate que sea cuadrado (180x180, 152x152, etc.)

**P: El comando `npm run generate:icons` falla**
- R: Asegúrate de instalar sharp: `npm install sharp`
- R: Verifica que logo.svg exista en `public/`

## 📚 Recursos

- [Web App Manifest Spec](https://www.w3.org/TR/appmanifest/)
- [PWA Documentation](https://developer.mozilla.org/en-US/docs/Web/Progressive_web_apps)
- [Apple Web Clips](https://developer.apple.com/library/archive/documentation/AppleApplications/Reference/SafariWebContent/ConfiguringWebApplications/ConfiguringWebApplications.html)
