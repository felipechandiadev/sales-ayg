# 📋 Quick Reference - dev-docs

## 🎯 Objetivo
Sistema profesional de documentación basado en **Vivliostyle** que genera PDFs de calidad corporate.

## 📦 Contenido Incluido

### Archivos de Configuración ✅
- `package.json` - Dependencias npm
- `vite.config.js` - Bundler Vite
- `vivliostyle.config.js` - Configuración Vivliostyle
- `tailwind.config.js` - Estilos Tailwind
- `postcss.config.js` - PostCSS
- `.gitignore` - Git ignore
- `.vivliostyle.rc.json` - Config avanzada Vivliostyle

### Estilos ✅
- `src/style.css` - Estilos base globales (NO MODIFICAR)
- `content/styles/main.css` - Estilos personalizados (EDITABLE)

### Contenido Inicial ✅
- `content/01-portada.html` - Portada profesional
- `content/02-indice.html` - Tabla de contenidos
- `content/03-arquitectura.html` - Arquitectura general
- `content/04-backend.html` - Documentación backend
- `content/05-mobile.html` - Documentación mobile
- `content/06-web-admin.html` - Documentación web

### Documentación ✅
- `README.md` - Guía completa de uso
- `SETUP.md` - Setup inicial y personalización

## 🚀 Inicio Rápido

```bash
# 1. Instalar
npm install

# 2. Preview (recomendado)
npm run vivliostyle:preview

# 3. Generar PDF
npm run vivliostyle:build
```

El PDF estará en `output.pdf`.

## 📝 Scripts Disponibles

| Comando | Propósito |
|---------|-----------|
| `npm install` | Instalar dependencias |
| `npm run dev` | Servidor Vite (desarrollo) |
| `npm run build` | Build Vite |
| `npm run vivliostyle:preview` | Abrir preview interactivo |
| `npm run vivliostyle:build` | **Generar PDF final** |

## 📁 Estructura

```
dev-docs/
├── content/               👈 Tu contenido
│   ├── 01-portada.html
│   ├── 02-indice.html
│   ├── 03-arquitectura.html
│   ├── 04-backend.html
│   ├── 05-mobile.html
│   ├── 06-web-admin.html
│   ├── styles/
│   │   └── main.css       👈 Personaliza colores aquí
│   └── data/
├── src/
│   └── style.css          🚫 NO MODIFICAR
├── public/
│   └── images/            👈 Agrega logos/imágenes
├── README.md              📖 Guía completa
├── SETUP.md               🔧 Setup y personalización
├── package.json           📦 Dependencias
├── vivliostyle.config.js  ⚙️ Config principal
└── output.pdf             📄 PDF GENERADO
```

## 🎨 Personalización

### Cambiar colores
```css
/* En content/styles/main.css */
:root {
  --color-primary: #3b82f6;
  --color-secondary: #1e40af;
}
```

### Cambiar tamaño de página
```javascript
// En vivliostyle.config.js
size: 'A4',  // o 'letter', 'legal', etc
```

### Agregar página
1. Crea `content/07-mipage.html`
2. Actualiza entry en `vivliostyle.config.js`
3. Ejecuta `npm run vivliostyle:build`

## 🎯 Clases CSS Útiles

```html
<!-- Portada -->
<section class="cover">...</section>

<!-- Capítulo -->
<section class="chapter">...</section>

<!-- Tabla de contenidos -->
<section class="toc">...</section>

<!-- Notas -->
<div class="note">...</div>
<div class="warning">...</div>
<div class="success">...</div>

<!-- Evitar ruptura -->
<div class="avoid-break">...</div>

<!-- Forzar ruptura -->
<div class="page-break"></div>
```

## 📊 Páginas Incluidas

1. **Portada** - Profesional con gradiente
2. **Índice** - Tabla de contenidos
3. **Arquitectura** - Descripción general y stack
4. **Backend** - NestJS + DDD + arquitectura
5. **Mobile** - React Native + offline-first
6. **Web Admin** - Next.js + Feature-First

**Total:** 6 páginas base (~50KB de contenido HTML)

## ⚡ Ventajas

✅ Generación rápida de PDFs profesionales  
✅ CSS Paged Media para control preciso de layout  
✅ Responsive design automático  
✅ Sincronización de estilos Tailwind  
✅ Build optimizado con Vite  
✅ Preview interactivo antes de generar  
✅ Fácil versionado y actualización  

## 🔗 Recursos

- [Vivliostyle Docs](https://docs.vivliostyle.org/)
- [CSS Paged Media](https://www.w3.org/TR/css-page-3/)
- [Vite Guide](https://vitejs.dev/guide/)

## 📈 Próximos Pasos

1. **Content**: Agrega 4-5 páginas más
2. **Branding**: Personaliza colores y logo
3. **Automation**: Setup GitHub Actions para generar automáticamente
4. **Distribution**: Publica PDF en servidor o Drive

## 🆘 Help

- Lee `README.md` para guía completa
- Lee `SETUP.md` para personalización
- Ejecuta `npm run vivliostyle:preview` para debugging visual
- Revisa `vivliostyle.config.js` para configuración general

---

**Sistema listo para generar documentación profesional de Sales AYG**

Generado: 24 de Marzo de 2026
