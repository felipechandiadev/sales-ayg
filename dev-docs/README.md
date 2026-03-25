# Sistema de Documentación - Sales AYG

## 📚 ¿Qué es dev-docs?

`dev-docs` es un **sistema profesional de documentación** basado en **Vivliostyle** que genera reportes en HTML y PDF con estilo corporate.

Utiliza:
- **Vite** para bundling y desarrollo rápido
- **Vivliostyle** para layout avanzado y generación de PDF con CSS Paged Media
- **Tailwind CSS** para estilos modernos
- **Node.js + npm** como stack

## 🚀 Guía Rápida

### Instalación

```bash
# 1. Instala dependencias
npm install

# 2. (Opcional) Preview del documento
npm run vivliostyle:preview

# 3. Genera el PDF final
npm run vivliostyle:build
```

### Scripts Disponibles

| Script | Descripción |
|--------|-------------|
| `npm install` | Instala todas las dependencias |
| `npm run dev` | Inicia servidor Vite en desarrollo |
| `npm run build` | Build de Vite |
| `npm run vivliostyle:preview` | Abre preview interactivo del documento |
| `npm run vivliostyle:build` | **Genera PDF final** (output.pdf) |

## 📁 Estructura

```
dev-docs/
├── content/                    # 👈 Tu contenido
│   ├── *.html                  # Páginas del documento
│   ├── styles/
│   │   └── main.css            # Estilos personalizados
│   └── data/
│       └── config.json         # Configuración de documento
├── src/
│   └── style.css               # Estilos base globales
├── public/
│   └── images/                 # Assets (logos, imágenes)
├── vivliostyle.config.js       # Configuración principal
├── vite.config.js              # Configuración Vite
├── package.json                # Dependencias npm
└── output.pdf                  # 👈 PDF generado (salida)
```

## ✏️ Cómo Agregar Contenido

### 1. Crear página HTML

Crea archivos en `content/` siguiendo este formato:

```html
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Mi Capítulo</title>
    <link rel="stylesheet" href="styles/main.css">
</head>
<body>
    <section class="chapter">
        <h2>Mi Capítulo</h2>
        <p>Contenido aquí...</p>
    </section>
</body>
</html>
```

### 2. Registrar en vivliostyle.config.js

Edita el arreglo `entry`:

```javascript
// vivliostyle.config.js
export default {
  // ...
  entry: [
    'content/01-portada.html',
    'content/02-indice.html',
    'content/03-tu-pagina.html',    // ← Agrega aquí
  ],
  // ...
};
```

### 3. Generar PDF

```bash
npm run vivliostyle:build
```

El PDF se generará en `output.pdf`.

## 🎨 Estilos Disponibles

### Clases CSS que puedes usar

```html
<!-- Portada -->
<section class="cover">
    <h1>Título Principal</h1>
</section>

<!-- Capítulo normal -->
<section class="chapter">
    <h2>Título de Capítulo</h2>
    <p>Contenido...</p>
</section>

<!-- Notas y callouts -->
<div class="note">
    <strong>Nota:</strong>
    Información adicional
</div>

<div class="warning">
    <strong>Advertencia:</strong>
    Información importante
</div>

<div class="success">
    <strong>Éxito:</strong>
    Información positiva
</div>

<!-- Código -->
<pre><code>const ejemplo = "código";</code></pre>

<!-- Tablas -->
<table>
    <thead>
        <tr>
            <th>Encabezado</th>
        </tr>
    </thead>
    <tbody>
        <tr>
            <td>Dato</td>
        </tr>
    </tbody>
</table>

<!-- Evitar romper página -->
<section class="avoid-break">
    Contenido que no debe dividirse
</section>

<!-- Forzar división de página -->
<div class="page-break"></div>
```

## 🎯 Funciones Principales

### Tabla de Contenidos Automática

Vivliostyle puede generar TOC automáticamente si usas estilos CSS:

```css
/* En main.css */
.toc {
    page-break-after: always;
}

.toc ul {
    list-style: none;
}
```

### Numeración de Páginas

Los números de página se agregan automáticamente en el footer (configurable en `src/style.css`):

```css
@page {
  @bottom-center {
    content: counter(page);
  }
}
```

### Saltos de Página

Control automático de saltos:

```css
.chapter {
    page-break-before: always;  /* Nuevo capítulo en página nueva */
}

.avoid-break {
    break-inside: avoid;        /* No partir este elemento */
}
```

## 📖 Documentación Actual

El proyecto incluye documentación lista para usar:

- **01-portada.html** - Portada profesional
- **02-indice.html** - Tabla de contenidos
- **03-arquitectura.html** - Descripción de arquitectura general
- **04-backend.html** - Documentación del backend
- **05-mobile.html** - Documentación de app móvil
- **06-web-admin.html** - Documentación del panel web

**💡 Tip:** Estas páginas sirven como ejemplos. Puedes usarlas como base para tu propia documentación.

## ⚙️ Configuración Avanzada

### Cambiar tamaño de página

En `vivliostyle.config.js`:

```javascript
export default {
  size: 'A4',  // Cambiar a A4, legal, etc
  // ...
};
```

### Agregar favicon

Edita `index.html`:

```html
<head>
    <link rel="icon" href="/path/to/favicon.ico" />
</head>
```

### Personalizar colores

Edita `content/styles/main.css`:

```css
:root {
  --color-primary: #3b82f6;      /* Azul */
  --color-secondary: #1e40af;    /* Azul oscuro */
  --color-accent: #f59e0b;       /* Ámbar */
}
```

## 🔗 Recursos Útiles

- [Documentación Vivliostyle](https://docs.vivliostyle.org/)
- [CSS Paged Media](https://www.w3.org/TR/css-page-3/)
- [Tailwind CSS](https://tailwindcss.com/)
- [Vite Documentation](https://vitejs.dev/)

## 📝 Checklist para Nuevo Documento

- ✅ Crear archivos HTML en `content/`
- ✅ Actualizar `vivliostyle.config.js` con `entry: []`
- ✅ Personalizar estilos en `content/styles/main.css`
- ✅ Ejecutar `npm run vivliostyle:build`
- ✅ Revisar `output.pdf`

## 🐛 Troubleshooting

### El PDF no se genera

```bash
# Limpia caché y reinicia
rm -rf .vivliostyle/ node_modules/
npm install
npm run vivliostyle:build
```

### Los estilos no se aplican

- Verifica que `vivliostyle.config.js` apunte a `content/styles/main.css`
- Abre preview con `npm run vivliostyle:preview` para debugging visual
- Revisa la consola de errores

### Las imágenes no aparecen

- Coloca imágenes en `public/images/`
- Referencia como: `<img src="/images/mi-imagen.png" />`

## 📚 Próximas Secciones a Documentar

Considera agregar:

1. **Seguridad y Autenticación** - Flujos JWT, roles, permisos
2. **Base de Datos** - Esquema relacional, entidades, relaciones
3. **API Reference** - Endpoints detallados con ejemplos
4. **Guía de Instalación** - Setup paso a paso
5. **Flujos de Negocio** - Escenarios reales de uso
6. **Testing** - Estrategias de testing por aplicación
7. **Deployment** - Guía de despliegue a producción
8. **Troubleshooting** - Solución de problemas comunes

## 📞 Soporte

Para preguntas sobre Vivliostyle o generación de documentos, consulta:
- [Issues de Vivliostyle](https://github.com/vivliostyle/vivliostyle.js/issues)
- [Slack de Vivliostyle](https://slack.vivliostyle.org/)

---

**Última actualización:** 24 de Marzo de 2026

*Sistema de documentación listo para usar. ¡Empieza a documentar!*
