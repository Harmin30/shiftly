"use client";

import { useState, useEffect } from "react";

export function useNetworkStatus() {
  const [isOnline, setIsOnline] = useState<boolean>(() =>
    typeof window !== "undefined" ? navigator.onLine : true
  );
  const [isSlow] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const connection = (navigator as unknown as { connection?: { effectiveType?: string; rtt?: number } }).connection;
    return Boolean(connection && (connection.effectiveType === "2g" || (connection.rtt && connection.rtt > 1000)));
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);

    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  return { isOnline, isSlow };
}
