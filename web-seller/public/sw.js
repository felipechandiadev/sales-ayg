// Service Worker para Sales AYG PWA
const CACHE_NAME = 'sales-ayg-v1';
const RUNTIME_CACHE = 'sales-ayg-runtime-v1';
const ASSETS_CACHE = 'sales-ayg-assets-v1';

// Archivos para cachear en instalación
const PRECACHE_URLS = [
  '/',
  '/home',
  '/clientes',
  '/ventas',
  '/perfil',
  '/offline.html',
];

// Instalación del Service Worker
self.addEventListener('install', (event) => {
  console.log('[SW] Installing Service Worker...');
  
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then((cache) => {
        console.log('[SW] Caching precache URLs');
        return cache.addAll(PRECACHE_URLS);
      })
      .then(() => self.skipWaiting())
  );
});

// Activación del Service Worker
self.addEventListener('activate', (event) => {
  console.log('[SW] Activating Service Worker...');
  
  event.waitUntil(
    caches
      .keys()
      .then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (
              cacheName !== CACHE_NAME &&
              cacheName !== RUNTIME_CACHE &&
              cacheName !== ASSETS_CACHE
            ) {
              console.log('[SW] Deleting old cache:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      })
      .then(() => self.clients.claim())
  );
});

// Estrategia de fetch: Network First para API, Cache First para assets
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Ignorar solicitudes no-GET
  if (request.method !== 'GET') {
    event.respondWith(fetch(request));
    return;
  }

  // API calls: Network First
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          // Cachear respuestas exitosas
          if (response.status === 200) {
            const clone = response.clone();
            caches.open(RUNTIME_CACHE).then((cache) => {
              cache.put(request, clone);
            });
          }
          return response;
        })
        .catch(() => {
          // Fallback a caché si la red falla
          return caches.match(request);
        })
    );
    return;
  }

  // Assets estáticos: Cache First
  if (
    url.pathname.match(/\.(js|css|png|jpg|svg|gif|woff|woff2|ttf|eot)$/i)
  ) {
    event.respondWith(
      caches
        .match(request)
        .then((response) => {
          if (response) {
            // Actualizar caché en background sin consumirme el body principal
            fetch(request).then((freshResponse) => {
              const cacheResponse = freshResponse.clone();
              caches.open(ASSETS_CACHE).then((cache) => {
                cache.put(request, cacheResponse);
              });
            });
            return response;
          }
          return fetch(request).then((networkResponse) => {
            const cacheResponse = networkResponse.clone();
            caches.open(ASSETS_CACHE).then((cache) => {
              cache.put(request, cacheResponse);
            });
            return networkResponse;
          });
        })
        .catch(() => new Response('Asset not available offline'))
    );
    return;
  }

  // HTML pages: Network First with Cache Fallback
  if (request.headers.get('accept').includes('text/html')) {
    event.respondWith(
      fetch(request)
        .then((response) => {
          const clone = response.clone();
          caches.open(RUNTIME_CACHE).then((cache) => {
            cache.put(request, clone);
          });
          return response;
        })
        .catch(() => {
          return (
            caches.match(request) ||
            caches.match('/offline.html') ||
            new Response('Page not available offline')
          );
        })
    );
    return;
  }

  // Default: Network First
  event.respondWith(
    fetch(request)
      .then((response) => {
        const clone = response.clone();
        caches.open(RUNTIME_CACHE).then((cache) => {
          cache.put(request, clone);
        });
        return response;
      })
      .catch(() => caches.match(request))
  );
});

// Sincronización en background
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync:', event.tag);
  
  if (event.tag === 'sync-ventas') {
    event.waitUntil(syncVentas());
  }
});

async function syncVentas() {
  try {
    const response = await fetch('/api/ventas/sync', {
      method: 'POST',
    });
    console.log('[SW] Ventas synced:', response.status);
  } catch (error) {
    console.error('[SW] Sync failed:', error);
  }
}

// Notificaciones push
self.addEventListener('push', (event) => {
  const data = event.data ? event.data.json() : {};
  const options = {
    body: data.body || 'Nueva notificación',
    icon: '/icon-192x192.png',
    badge: '/icon-192x192.png',
    tag: 'sales-ayg-notification',
    requireInteraction: false,
  };

  event.waitUntil(self.registration.showNotification(data.title || 'Sales AYG', options));
});

// Click en notificación
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      for (let client of clientList) {
        if (client.url === '/' && 'focus' in client) {
          return client.focus();
        }
      }
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});
