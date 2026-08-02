"use client";

import { useState, useEffect, useRef, useCallback } from "react";

export function useSWUpdate() {
  const [updateAvailable, setUpdateAvailable] = useState<boolean>(false);
  const [waitingWorker, setWaitingWorker] = useState<ServiceWorker | null>(null);
  const [isUpdating, setIsUpdating] = useState<boolean>(false);
  const refreshingRef = useRef<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    // Check if user dismissed update prompt during this browser session
    const isDismissed = sessionStorage.getItem("shiftly_update_dismissed_session") === "true";

    const handleRegistration = (reg: ServiceWorkerRegistration) => {
      // 1. Check if a worker is already waiting (installed in background previously)
      if (reg.waiting) {
        setWaitingWorker(reg.waiting);
        if (!isDismissed) setUpdateAvailable(true);
        return;
      }

      // 2. Listen for new update installed during current session
      reg.addEventListener("updatefound", () => {
        const newWorker = reg.installing;
        if (!newWorker) return;

        newWorker.addEventListener("statechange", () => {
          if (newWorker.state === "installed" && navigator.serviceWorker.controller) {
            setWaitingWorker(newWorker);
            if (!isDismissed) setUpdateAvailable(true);
          }
        });
      });
    };

    navigator.serviceWorker.getRegistration().then((reg) => {
      if (reg) handleRegistration(reg);
    });

    // Handle controllerchange event safely with single-reload guard
    const handleControllerChange = () => {
      if (refreshingRef.current) return;
      refreshingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener("controllerchange", handleControllerChange);

    return () => {
      navigator.serviceWorker.removeEventListener("controllerchange", handleControllerChange);
    };
  }, []);

  const activateUpdate = useCallback(() => {
    setIsUpdating(true);
    if (waitingWorker) {
      waitingWorker.postMessage({ type: "SKIP_WAITING" });
    } else if (typeof window !== "undefined" && !refreshingRef.current) {
      refreshingRef.current = true;
      window.location.reload();
    }
  }, [waitingWorker]);

  const dismissUpdate = useCallback(() => {
    setUpdateAvailable(false);
    if (typeof sessionStorage !== "undefined") {
      sessionStorage.setItem("shiftly_update_dismissed_session", "true");
    }
  }, []);

  return {
    updateAvailable,
    isUpdating,
    activateUpdate,
    dismissUpdate,
  };
}
