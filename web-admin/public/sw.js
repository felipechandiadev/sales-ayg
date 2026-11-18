// Service Worker de Ventas AyG (PWA).
//
// Qué cachea y qué no:
// - Páginas HTML y /api/*: nunca se guardan. Contienen datos de clientes, ventas y la sesión
//   (incluido el token de acceso en /api/auth/session); en un equipo compartido quedarían en disco.
// - Sin conexión, una navegación muestra /offline.html.
// - Assets estáticos (/_next/static, /icons, fuentes e imágenes): red primero y caché de respaldo,
//   para que nunca se sirva un chunk desactualizado.
const VERSION = 'v2';
const SHELL_CACHE = `admin-ayg-shell-${VERSION}`;
const ASSETS_CACHE = `admin-ayg-assets-${VERSION}`;
const KNOWN_CACHES = [SHELL_CACHE, ASSETS_CACHE];

const OFFLINE_URL = '/offline.html';
const DEFAULT_NOTIFICATION_URL = '/admin/notifications';

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches
      .open(SHELL_CACHE)
      // Una URL que falle no debe impedir la instalación del Service Worker.
      .then((cache) => cache.add(OFFLINE_URL).catch((err) => console.warn('[SW] No se pudo cachear', OFFLINE_URL, err)))
      .then(() => self.skipWaiting()),
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches
      .keys()
      .then((names) => Promise.all(names.filter((name) => !KNOWN_CACHES.includes(name)).map((name) => caches.delete(name))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener('message', (event) => {
  if (event.data && event.data.type === 'SKIP_WAITING') self.skipWaiting();
});

const isStaticAsset = (url) =>
  url.pathname.startsWith('/_next/static/') ||
  url.pathname.startsWith('/icons/') ||
  /\.(?:js|css|png|jpe?g|svg|gif|webp|ico|woff2?|ttf|eot)$/i.test(url.pathname);

/** Network first; on success refresh the cache, on failure fall back to the cached copy. */
const networkFirstAsset = async (request) => {
  try {
    const response = await fetch(request);
    if (response.ok) {
      const cache = await caches.open(ASSETS_CACHE);
      cache.put(request, response.clone());
    }
    return response;
  } catch (error) {
    const cached = await caches.match(request);
    if (cached) return cached;
    throw error;
  }
};

self.addEventListener('fetch', (event) => {
  const { request } = event;
  if (request.method !== 'GET') return;

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) return;
  if (url.pathname.startsWith('/api/')) return; // siempre a la red, sin caché

  if (request.mode === 'navigate') {
    event.respondWith(
      fetch(request).catch(async () => (await caches.match(OFFLINE_URL)) || new Response('Sin conexión', { status: 503 })),
    );
    return;
  }

  if (isStaticAsset(url)) {
    event.respondWith(networkFirstAsset(request));
  }
});

// Notificaciones push (requieren que el backend envíe Web Push; hoy las alertas llegan por WebSocket).
self.addEventListener('push', (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
  } catch (error) {
    data = { body: event.data ? event.data.text() : '' };
  }

  event.waitUntil(
    self.registration.showNotification(data.title || 'Ventas AyG', {
      body: data.body || 'Nueva notificación',
      icon: '/icons/icon-192x192.png',
      badge: '/icons/icon-96x96.png',
      tag: data.tag || 'admin-ayg-notification',
      data: { url: data.url || DEFAULT_NOTIFICATION_URL },
      requireInteraction: false,
    }),
  );
});

// Al tocar una notificación: enfoca una ventana de la app y navega a su destino.
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const target = new URL((event.notification.data && event.notification.data.url) || DEFAULT_NOTIFICATION_URL, self.location.origin).href;

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async (windows) => {
      const existing = windows.find((client) => 'focus' in client);
      if (existing) {
        await existing.focus();
        if ('navigate' in existing && existing.url !== target) await existing.navigate(target);
        return;
      }
      if (self.clients.openWindow) await self.clients.openWindow(target);
    }),
  );
});
