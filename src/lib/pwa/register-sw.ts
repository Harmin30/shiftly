export async function registerServiceWorker(
  onUpdateFound?: (registration: ServiceWorkerRegistration) => void
): Promise<ServiceWorkerRegistration | null> {
  if (typeof window === "undefined" || !("serviceWorker" in navigator)) {
    return null;
  }

  const doRegister = async (): Promise<ServiceWorkerRegistration | null> => {
    try {
      const registration = await navigator.serviceWorker.register("/sw.js", {
        scope: "/",
      });

      registration.addEventListener("updatefound", () => {
        const installingWorker = registration.installing;
        if (!installingWorker) return;

        installingWorker.addEventListener("statechange", () => {
          if (installingWorker.state === "installed") {
            if (navigator.serviceWorker.controller) {
              if (onUpdateFound) {
                onUpdateFound(registration);
              }
            }
          }
        });
      });

      return registration;
    } catch (error) {
      console.warn("Shiftly ServiceWorker registration bypassed/failed:", error);
      return null;
    }
  };

  if (document.readyState === "complete" || document.readyState === "interactive") {
    return doRegister();
  }

  return new Promise((resolve) => {
    window.addEventListener("load", async () => {
      const reg = await doRegister();
      resolve(reg);
    });
  });
}
