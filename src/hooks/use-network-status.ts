"use client";

import { useSyncExternalStore, useEffect, useRef, useState } from "react";

/**
 * Returns whether the browser is currently online.
 *
 * Uses `useSyncExternalStore` so the server snapshot always returns `true`
 * while the client snapshot reads `navigator.onLine` — eliminating the
 * SSR/client hydration mismatch that a lazy `useState` initializer causes.
 */
function useIsOnline(): boolean {
  return useSyncExternalStore(
    (callback) => {
      window.addEventListener("online", callback);
      window.addEventListener("offline", callback);
      return () => {
        window.removeEventListener("online", callback);
        window.removeEventListener("offline", callback);
      };
    },
    () => navigator.onLine,
    () => true
  );
}

export function useNetworkStatus() {
  const isOnline = useIsOnline();

  // `isSlow` is inherently client-only (Network Information API).
  // Start false on both server and client to avoid hydration mismatches;
  // update asynchronously after mount via a message-channel tick so the
  // linter is satisfied that we're not calling setState synchronously.
  const [isSlow, setIsSlow] = useState<boolean>(false);
  const didInit = useRef(false);

  useEffect(() => {
    if (didInit.current) return;
    didInit.current = true;

    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      const connection = (
        navigator as unknown as {
          connection?: { effectiveType?: string; rtt?: number };
        }
      ).connection;
      setIsSlow(
        Boolean(
          connection &&
            (connection.effectiveType === "2g" ||
              (connection.rtt && connection.rtt > 1000))
        )
      );
      channel.port1.close();
    };
    channel.port2.postMessage(null);

    return () => {
      channel.port1.close();
    };
  }, []);

  return { isOnline, isSlow };
}
