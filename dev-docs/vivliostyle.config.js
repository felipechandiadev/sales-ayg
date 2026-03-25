export default {
  title: 'Sales AYG - Documentación Técnica',
  author: 'Sales AYG Team',
  language: 'es',
  size: 'letter',
  theme: [
    'content/styles/main.css',
  ],
  entry: [
    'content/01-portada.html',
    'content/02-indice.html',
    'content/03-introduccion-vision.html',
    'content/04-requerimientos.html',
    'content/05-arquitectura.html',
    'content/06-modelo-datos.html',
    'content/07-interfaces-ux.html',
    'content/08-seguridad-auditoria.html',
    'content/09-despliegue-mantenimiento.html',
    'content/10-event-driven-architecture.html',
  ],
  output: [
    './output.pdf',
    {
      path: './book',
      format: 'webpub',
    },
  ],
  workspaceDir: '.vivliostyle',
  copyAsset: {
    includes: [
      'public/**/*',
      'src/**/*'
    ]
  },
  viewerParam: 'spread=true',
};
