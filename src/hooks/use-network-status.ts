"use client";

import { useState, useEffect } from "react";

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(true);
  const [isSlow, setIsSlow] = useState<boolean>(false);

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Read browser online state after initial hydration
    setIsOnline(navigator.onLine);

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    const connection = (
      navigator as unknown as {
        connection?: { effectiveType?: string; rtt?: number };
      }
    ).connection;

    if (connection) {
      setIsSlow(
        Boolean(
          connection.effectiveType === "2g" ||
            (connection.rtt && connection.rtt > 1000)
        )
      );
    }

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline, isSlow };
}
