export function registerServiceWorker(onUpdateFound?: (registration: ServiceWorkerRegistration) => void) {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
    return;
  }

  window.addEventListener('load', async () => {
    try {
      const registration = await navigator.serviceWorker.register('/sw.js', {
        scope: '/',
      });

      registration.addEventListener('updatefound', () => {
        const installingWorker = registration.installing;
        if (!installingWorker) return;

        installingWorker.addEventListener('statechange', () => {
          if (installingWorker.state === 'installed') {
            if (navigator.serviceWorker.controller) {
              // New content is available; please refresh.
              if (onUpdateFound) {
                onUpdateFound(registration);
              }
            }
          }
        });
      });
    } catch (error) {
      console.warn('Shiftly ServiceWorker registration bypassed/failed:', error);
    }
  });
}
