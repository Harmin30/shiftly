// Shiftly v3 Production Service Worker with Native Push & Navigation Routing
const CACHE_NAME = 'shiftly-v3-cache-v4';
const STATIC_CACHE_NAME = 'shiftly-static-v4';
const DATA_CACHE_NAME = 'shiftly-data-v4';


// Pre-cache ONLY immutable static assets (never dynamic/authenticated routes like /home or /login)
const PRECACHE_ASSETS = [
  '/offline',
  '/manifest.json',
  '/icons/icon-192x192.png',
  '/icons/icon-512x512.png',
  '/icons/apple-touch-icon.png',
  '/favicon-32x32.png',
  '/favicon-16x16.png',
  // iOS PWA startup splash images — served as apple-touch-startup-image
  // Pre-caching ensures they're available on cold start without network delay
  '/icons/splash-iphone16promax.png',
  '/icons/splash-iphone16pro.png',
  '/icons/splash-iphone14plus.png',
  '/icons/splash-iphone14.png',
  '/icons/splash-iphonese.png',
  '/icons/splash-iphone13mini.png',
  '/icons/splash-ipadpro129.png',
  '/icons/splash-ipadpro11.png',
  '/icons/splash-ipadair.png',
  '/icons/splash-ipadmini.png',
  '/icons/splash-ipad102.png',
];


// ─── Cold Start Grace Period ──────────────────────────────────────────────────
// On iOS/Android cold start, the OS network stack can take 400–1500ms to
// re-initialize before fetch requests succeed. We track the SW activation
// timestamp and treat the first STARTUP_GRACE_PERIOD_MS as a "startup window"
// where we apply more lenient timeouts and NEVER serve the /offline page.
//
// Rationale: 300ms was the old timeout — too short for cold start. The user
// was online but the network fetch hadn't resolved yet, so the SW was serving
// the cached /offline page as a navigation fallback, causing false offline UI.
const STARTUP_GRACE_PERIOD_MS = 12_000; // 12s covers even the slowest cold starts
const NAV_TIMEOUT_COLD_MS     =  8_000; // long timeout during grace period
const NAV_TIMEOUT_WARM_MS     =  3_000; // shorter timeout for warm navigations

// Tracks when the SW last took control of clients (set in activate event)
let swActivatedAt = Date.now();

function isInStartupGracePeriod() {
  return (Date.now() - swActivatedAt) < STARTUP_GRACE_PERIOD_MS;
}
// ─────────────────────────────────────────────────────────────────────────────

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

// Helper to get a valid, non-redirected 200 OK cached fallback for navigation.
// When skipOfflinePage is true (during startup grace period), /offline is NOT
// included as a fallback key — preventing false "offline" navigation on cold start.
async function getValidCachedNavigationResponse(request, skipOfflinePage) {
  const keysToTry = skipOfflinePage ? [request] : [request, '/offline'];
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
  // Reset the activation timestamp so the grace period starts fresh every time
  // the SW takes control of clients (first install and after updates).
  swActivatedAt = Date.now();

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

  // 4. HTML Page Navigations -> Network First with Adaptive Timeout & Cached Fallback
  //
  // COLD START SAFETY: During the startup grace period (first ~12s after SW
  // activation), we:
  //   a) Use a longer network timeout (8s vs 3s) to allow the OS network stack
  //      to fully initialize on iOS/Android cold launch.
  //   b) NEVER serve /offline as a fallback — the device is likely online but
  //      the network hasn't stabilized yet. We either wait for the network
  //      or serve a valid cached page (app shell), but NOT /offline.
  //
  // After the grace period, the shorter 3s timeout applies and /offline can be
  // served as a genuine last-resort fallback when confirmed offline.
  if (request.mode === 'navigate') {
    const coldStart = isInStartupGracePeriod();
    const navTimeout = coldStart ? NAV_TIMEOUT_COLD_MS : NAV_TIMEOUT_WARM_MS;

    event.respondWith(
      new Promise((resolve) => {
        let isSettled = false;

        const timeoutId = setTimeout(() => {
          if (!isSettled) {
            // skipOfflinePage=coldStart: during startup, skip /offline fallback
            // to prevent false offline navigation on a slow-starting-but-online device.
            getValidCachedNavigationResponse(request, coldStart).then((cachedFallback) => {
              if (cachedFallback && !isSettled) {
                isSettled = true;
                resolve(cachedFallback);
              }
              // If no cached fallback found during cold start, the promise stays
              // pending — we keep waiting for the network fetch below to resolve.
              // Better to keep waiting than to show a false offline page.
            });
          }
        }, navTimeout);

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
              // On network error: same rule — skip /offline during cold start grace period.
              // If genuinely offline with no cached page during cold start, the browser
              // shows its own error UI — preferable to a false offline page.
              getValidCachedNavigationResponse(request, coldStart).then((cachedFallback) => {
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
