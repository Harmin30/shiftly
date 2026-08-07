// Shiftly v2 Production Service Worker with Native Push & Navigation Routing
const CACHE_NAME = 'shiftly-v2-cache-v2';
const STATIC_CACHE_NAME = 'shiftly-static-v2';
const DATA_CACHE_NAME = 'shiftly-data-v2';

const PRECACHE_ASSETS = [
  '/home',
  '/login',
  '/offline',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png',
  '/favicon-32x32.png',
  '/favicon-16x16.png'
];

// Install Event - Pre-cache Core App Shell & Offline Page
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(STATIC_CACHE_NAME).then((cache) => {
      return cache.addAll(PRECACHE_ASSETS).catch((err) => {
        console.warn('SW Precache warning:', err);
      });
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
        if (cachedResponse) {
          fetch(request)
            .then((networkResponse) => {
              if (networkResponse.status === 200) {
                caches.open(STATIC_CACHE_NAME).then((cache) => cache.put(request, networkResponse));
              }
            })
            .catch(() => {});
          return cachedResponse;
        }

        return fetch(request).then((networkResponse) => {
          if (networkResponse.status === 200) {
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
          if (networkResponse.status === 200) {
            const responseToCache = networkResponse.clone();
            caches.open(DATA_CACHE_NAME).then((cache) => cache.put(request, responseToCache));
          }
          return networkResponse;
        })
        .catch(() => caches.match(request))
    );
    return;
  }

  // 4. HTML Page Navigations -> Network First with 300ms Timeout & Cached App Shell Fallback
  if (request.mode === 'navigate') {
    event.respondWith(
      new Promise((resolve) => {
        let isSettled = false;

        const timeoutId = setTimeout(() => {
          if (!isSettled) {
            caches.match(request).then((cachedResponse) => {
              if (cachedResponse && !isSettled) {
                isSettled = true;
                resolve(cachedResponse);
              } else if (!isSettled) {
                caches.match('/home').then((homeFallback) => {
                  if (homeFallback && !isSettled) {
                    isSettled = true;
                    resolve(homeFallback);
                  } else if (!isSettled) {
                    caches.match('/offline').then((offlineFallback) => {
                      if (offlineFallback && !isSettled) {
                        isSettled = true;
                        resolve(offlineFallback);
                      }
                    });
                  }
                });
              }
            });
          }
        }, 300);

        fetch(request)
          .then((networkResponse) => {
            if (networkResponse.status === 200) {
              const responseToCache = networkResponse.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, responseToCache));
            }
            if (!isSettled) {
              isSettled = true;
              clearTimeout(timeoutId);
              resolve(networkResponse);
            }
          })
          .catch(() => {
            if (!isSettled) {
              isSettled = true;
              clearTimeout(timeoutId);
              caches.match(request).then((cachedResponse) => {
                if (cachedResponse) {
                  resolve(cachedResponse);
                } else {
                  caches.match('/home').then((homeFallback) => {
                    if (homeFallback) {
                      resolve(homeFallback);
                    } else {
                      caches.match('/offline').then((offlineResponse) => resolve(offlineResponse));
                    }
                  });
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
