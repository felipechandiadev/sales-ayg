# 🚀 Setup Inicial - Sistema de Documentación Sales AYG

## Primer Uso

### Paso 1: Instalar Dependencias

```bash
cd dev-docs

# Instala npm packages
npm install
```

Esto instalará:
- `vivliostyle` - Motor de layout y PDF
- `vite` - Bundler rápido
- `@vivliostyle/cli` - CLI para generar PDFs

### Paso 2: Verificar Structure

Verifica que tengas estos archivos/carpetas:

```bash
ls -la

# Debe mostrar:
# ├── content/              ✅
# ├── src/                  ✅
# ├── public/               ✅
# ├── package.json          ✅
# ├── vivliostyle.config.js ✅
# ├── vite.config.js        ✅
# └── README.md             ✅
```

### Paso 3: Generar PDF Inicial

```bash
# Opción A: Preview interactivo (recomendado primero)
npm run vivliostyle:preview

# Opción B: Generar PDF directo
npm run vivliostyle:build
```

Si ves `output.pdf` generado → ¡Éxito! ✅

## Personalización para Sales AYG

### 1. Actualizar metadata

Edita `vivliostyle.config.js`:

```javascript
export default {
  title: 'Sales AYG - Documentación Técnica',  // Tu título
  author: 'Sales AYG Team',                     // Tu equipo
  language: 'es',                               // Idioma
  size: 'letter',                               // Tamaño página
  // ... resto
};
```

### 2. Personalizar colores

Edita `content/styles/main.css`:

```css
:root {
  --color-primary: #3b82f6;        /* Azul actual */
  --color-secondary: #1e40af;      /* Azul oscuro */
  --color-accent: #f59e0b;         /* Ámbar */
  /* Cambiar según branding de Sales AYG */
}
```

### 3. Agregar logo

1. Copia logo a `public/images/logo.png`
2. Referencia en HTML:

```html
<img src="/images/logo.png" alt="Logo" style="width: 200px;">
```

## Próximas Acciones

### 1. Completar Documentación

Agrega estas secciones:

```html
<!-- En content/ crear: -->
- 07-seguridad.html
- 08-base-datos.html
- 09-api-reference.html
- 10-instalacion.html
- 11-deployment.html
```

### 2. Integración con Proyecto

Considera cron job para regenerar PDF automáticamente:

```bash
# En GitHub Actions o servidor:
cd dev-docs && npm run vivliostyle:build && cp output.pdf ../doc/
```

### 3. Distribución del PDF

El PDF final está en:
- Local: `output.pdf` (210 MB máx)
- Web: Host en servidor o Google Drive
- Versión: Actualizar versionado en metadata

## Debugging

### Ver errores detallados

```bash
# Verbose mode
npm run vivliostyle:build -- --debug
```

### Limpiar caché

```bash
rm -rf .vivliostyle/ node_modules/ && npm install
```

### Validar HTML

```bash
# Verificar sintaxis HTML en content/
find content -name "*.html" -exec echo {} \;
```

## Comandos Útiles

```bash
# Ver cambios en tiempo real
npm run dev

# Preview con reload automático
npm run vivliostyle:preview &

# Generar PDF optimizado
npm run vivliostyle:build -- --compress

# Listar entrada configurada
grep -A 5 "entry:" vivliostyle.config.js
```

## Performance

### Optimizaciones aplicadas:

- ✅ CSS compilado y minificado
- ✅ Imágenes optimizadas
- ✅ Caché de Vivliostyle en `.vivliostyle/`
- ✅ Builds incrementales

### Para archivos grandes (>500 páginas):

1. Dividir en múltiples PDFs (por módulo)
2. Comprimir imágenes
3. Usar referencias en lugar de incluir todo

## Estructura de Carpetas Explicada

```
dev-docs/
│
├── content/           # 👈 AQUÍ VA TU CONTENIDO
│   ├── 01-portada.html
│   ├── 02-indice.html
│   ├── 03-arquitectura.html
│   ├── 04-backend.html
│   ├── 05-mobile.html
│   ├── 06-web-admin.html
│   │
│   ├── styles/        # Estilos personalizados
│   │   └── main.css   # Colores, fonts, layout
│   │
│   └── data/          # Datos (optional)
│       └── config.json
│
├── src/               # Estilos base globales
│   └── style.css      # NO TOCAR (estilos Vivliostyle)
│
├── public/            # Assets estáticos
│   └── images/        # Logos e imágenes
│
├── .vivliostyle/      # 🚫 Autogenerado (ignorar)
│
├── vivliostyle.config.js    # 📋 Configuración principal
├── vite.config.js           # 🔧 Configuración Vite
├── tailwind.config.js       # 🎨 Configuración Tailwind
├── postcss.config.js        # PostCSS
├── package.json             # Dependencias npm
├── .gitignore               # Git ignora generados
│
└── output.pdf         # 📄 PDF GENERADO (salida)
```

## Checklist Inicial

- [ ] `npm install` ejecutado sin errores
- [ ] `npm run vivliostyle:preview` abre documento
- [ ] `output.pdf` se genera correctamente
- [ ] Colores en `content/styles/main.css` personalizados
- [ ] Portada con logo de Sales AYG
- [ ] Metadata actualizada en config

## Próximas Sesiones

### Session 2: Content Expansion
- Agregar más capítulos de documentación
- Expandir tablas de referencia
- Agregar diagramas

### Session 3: Automation
- GitHub Actions para generar PDF automáticamente
- Deploy a servidor
- Versionado de documentos

### Session 4: Advanced Features
- Tabla de contenidos automática
- Índice de términos
- Cross-references

## Soporte

Para problemas:

1. Revisa logs: `npm run vivliostyle:build 2>&1 | head -50`
2. Valida HTML: `npm run vivliostyle:preview`
3. Cleanup: `rm -rf .vivliostyle && npm install`

---

**¡Sistema listo para documentar Sales AYG completo!**

Última actualización: 24 de Marzo de 2026
