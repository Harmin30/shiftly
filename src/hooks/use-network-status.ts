"use client";

import { useState, useEffect, useRef } from "react";

// ─── Startup Grace Period ─────────────────────────────────────────────────────
// On iOS/Android cold start, navigator.onLine can briefly return `false` before
// the OS network layer fully initializes for the app process. We debounce the
// offline state for the first STARTUP_DEBOUNCE_MS to avoid false offline UI.
// After that window, we confirm with a lightweight fetch probe before reporting
// offline, so we never flash the Offline page to an online user.
const STARTUP_DEBOUNCE_MS = 3_000;
// ─────────────────────────────────────────────────────────────────────────────

async function probeConnectivity(): Promise<boolean> {
  try {
    // Use a tiny, cacheable static asset. cache: 'no-store' forces a real network round-trip.
    const res = await fetch("/favicon-32x32.png", {
      method: "HEAD",
      cache: "no-store",
      signal: AbortSignal.timeout(4_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export function useNetworkStatus() {
  // Start with navigator.onLine if available, defaulting to true on the server
  // or when navigator is not yet initialized.
  const [isOnline, setIsOnline] = useState<boolean>(() => {
    if (typeof navigator === "undefined") return true;
    // During SSR/hydration or very early mount, treat as online to avoid
    // false offline state before the startup debounce has a chance to run.
    return true;
  });

  const startupDoneRef = useRef<boolean>(false);
  const probeInFlightRef = useRef<boolean>(false);

  useEffect(() => {
    // Mark the startup debounce window as complete after STARTUP_DEBOUNCE_MS.
    // Before this fires, we never report offline regardless of navigator.onLine.
    const startupTimer = setTimeout(() => {
      startupDoneRef.current = true;
      // After the grace period, sync with the actual navigator.onLine value.
      // If offline, trigger a probe to confirm before updating state.
      if (typeof navigator !== "undefined" && !navigator.onLine) {
        triggerOfflineCheck();
      }
    }, STARTUP_DEBOUNCE_MS);

    // Probe-gated offline reporter: confirms connectivity with a real fetch
    // before setting isOnline=false.  This prevents transient navigator.onLine
    // false-negatives (e.g. during iOS cellular handoff or Wi-Fi re-association)
    // from causing the Offline page to flash.
    const triggerOfflineCheck = () => {
      if (probeInFlightRef.current) return;
      probeInFlightRef.current = true;
      probeConnectivity().then((reachable) => {
        probeInFlightRef.current = false;
        setIsOnline(reachable);
      });
    };

    const handleOnline = () => {
      // Online event is always trustworthy — set immediately.
      setIsOnline(true);
    };

    const handleOffline = () => {
      // Offline event: only act if we're past the startup debounce window.
      // This prevents the early-startup navigator.onLine=false from triggering offline UI.
      if (!startupDoneRef.current) return;
      triggerOfflineCheck();
    };

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      clearTimeout(startupTimer);
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline, isSlow: false };
}

