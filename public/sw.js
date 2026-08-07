// Shiftly v3 Production Service Worker with Native Push & Navigation Routing
const CACHE_NAME = 'shiftly-v3-cache-v3';
const STATIC_CACHE_NAME = 'shiftly-static-v3';
const DATA_CACHE_NAME = 'shiftly-data-v3';

// Pre-cache ONLY immutable static assets (never dynamic/authenticated routes like /home or /login)
const PRECACHE_ASSETS = [
  '/offline',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png',
  '/favicon-32x32.png',
  '/favicon-16x16.png'
];

// Helper to strictly validate successful non-redirected 200 OK HTML/resource responses
function isValid200Response(response) {
  return (
    !!response &&
    response.ok === true &&
    response.status === 200 &&
    response.redirected === false &&
    (response.type === 'basic' || response.type === 'default')
  );
}

// Helper to get a valid, non-redirected 200 OK cached fallback for navigation
async function getValidCachedNavigationResponse(request) {
  const keysToTry = [request, '/offline'];
  for (const key of keysToTry) {
    try {
      const cached = await caches.match(key);
      if (isValid200Response(cached)) {
        return cached;
      }
    } catch {
      // ignore lookup error
    }
  }
  return null;
}

// Install Event - Pre-cache Core Static Assets Only
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then(async (cache) => {
      await Promise.all(
        PRECACHE_ASSETS.map(async (asset) => {
          try {
            const response = await fetch(asset, { cache: 'no-cache' });
            if (isValid200Response(response)) {
              await cache.put(asset, response);
            }
          } catch (err) {
            console.warn('[SW Precache] Skip failed asset:', asset, err);
          }
        })
      );
    })
  );
  self.skipWaiting();
});

// Activate Event - Clean Up Stale Caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames
          .filter((name) => name !== STATIC_CACHE_NAME && name !== DATA_CACHE_NAME && name !== CACHE_NAME)
          .map((name) => caches.delete(name))
      );
    }).then(() => self.clients.claim())
  );
});

// Fetch Event - Strategic Routing & Caching
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // 1. Never cache non-GET requests or Auth endpoints
  if (
    request.method !== 'GET' ||
    url.pathname.startsWith('/api/auth') ||
    url.hostname.includes('google') ||
    url.hostname.includes('accounts.google.com')
  ) {
    return;
  }

  // 2. Static Assets -> Cache First / Stale-While-Revalidate
  if (
    url.pathname.startsWith('/_next/static/') ||
    url.pathname.startsWith('/icons/') ||
    url.pathname.endsWith('.png') ||
    url.pathname.endsWith('.jpg') ||
    url.pathname.endsWith('.svg') ||
    url.pathname.endsWith('.css') ||
    url.pathname.endsWith('.js') ||
    url.pathname.endsWith('.woff2')
  ) {
    event.respondWith(
      caches.match(request).then((cachedResponse) => {
        if (isValid200Response(cachedResponse)) {
          fetch(request)
            .then((networkResponse) => {
              if (isValid200Response(networkResponse)) {
                caches.open(STATIC_CACHE_NAME).then((cache) => cache.put(request, networkResponse));
              }
            })
            .catch(() => {});
          return cachedResponse;
        }

        return fetch(request).then((networkResponse) => {
          if (isValid200Response(networkResponse)) {
            const responseToCache = networkResponse.clone();
            caches.open(STATIC_CACHE_NAME).then((cache) => cache.put(request, responseToCache));
          }
          return networkResponse;
        });
      })
    );
    return;
  }

  // 3. API Data GET Requests -> Network First, Fallback to Cache
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(
      fetch(request)
        .then((networkResponse) => {
          if (isValid200Response(networkResponse)) {
            const responseToCache = networkResponse.clone();
            caches.open(DATA_CACHE_NAME).then((cache) => cache.put(request, responseToCache));
          }
          return networkResponse;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // 4. HTML Page Navigations -> Network First with 300ms Timeout & Cached HTML/Offline Fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      new Promise((resolve) => {
        let isSettled = false;

        const timeoutId = setTimeout(() => {
          if (!isSettled) {
            getValidCachedNavigationResponse(request).then((cachedFallback) => {
              if (cachedFallback && !isSettled) {
                isSettled = true;
                resolve(cachedFallback);
              }
            });
          }
        }, 300);

        fetch(request)
          .then((networkResponse) => {
            // Only cache valid un-redirected 200 OK responses
            if (isValid200Response(networkResponse)) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
            }
            if (!isSettled) {
              isSettled = true;
              clearTimeout(timeoutId);
              // Resolve networkResponse as-is (lets browser handle redirects natively)
              resolve(networkResponse);
            }
          })
          .catch(() => {
            if (!isSettled) {
              isSettled = true;
              clearTimeout(timeoutId);
              getValidCachedNavigationResponse(request).then((cachedFallback) => {
                if (cachedFallback) {
                  resolve(cachedFallback);
                }
              });
            }
          });
      })
    );
    return;
  }
});

// Push Event Listener - Handle Native Push Notifications from Backend/VAPID
self.addEventListener('push', (event) => {
  let notificationData = {
    title: 'Shiftly Update',
    body: 'You have a new shift update.',
    icon: '/icons/icon-192x192.png',
    badge: '/favicon-32x32.png',
    url: '/home',
    tag: 'shiftly-notification',
  };

  if (event.data) {
    try {
      const payload = event.data.json();
      notificationData = {
        title: payload.title || notificationData.title,
        body: payload.body || notificationData.body,
        icon: payload.icon || notificationData.icon,
        badge: payload.badge || notificationData.badge,
        url: payload.deepLink || payload.url || notificationData.url,
        tag: payload.tag || notificationData.tag,
      };
    } catch {
      notificationData.body = event.data.text();
    }
  }

  event.waitUntil(
    self.registration.showNotification(notificationData.title, {
      body: notificationData.body,
      icon: notificationData.icon,
      badge: notificationData.badge,
      tag: notificationData.tag,
      data: { url: notificationData.url },
      renotify: false,
      requireInteraction: false,
      silent: false,
      vibrate: [100, 50, 100],
    })
  );
});

// Notification Click Listener - Focus Active Window & Deep Link Navigation
self.addEventListener('notificationclick', (event) => {
  event.notification.close();

  const targetUrl = (event.notification.data && event.notification.data.url) || '/home';

  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
      for (const client of clientList) {
        if ('focus' in client) {
          if (client.url.includes(targetUrl) || client.url.endsWith('/home')) {
            client.navigate(targetUrl);
            return client.focus();
          }
        }
      }
      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});

// Client Message Listener (SKIP_WAITING & CLEAR_CACHE)
self.addEventListener('message', (event) => {
  if (!event.data) return;

  if (event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }

  if (event.data.type === 'CLEAR_CACHE') {
    caches.keys().then((cacheNames) => {
      return Promise.all(cacheNames.map((name) => caches.delete(name)));
    });
  }
});
