"use client";

import { useState, useEffect, useRef } from "react";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { WifiOff, CheckCircle2 } from "lucide-react";

export function NetworkStatusBanner() {
  const { isOnline } = useNetworkStatus();
  const [showOnlineToast, setShowOnlineToast] = useState<boolean>(false);
  const wasOfflineRef = useRef<boolean>(false);

  useEffect(() => {
    if (!isOnline) {
      wasOfflineRef.current = true;
    } else if (wasOfflineRef.current) {
      wasOfflineRef.current = false;
      setShowOnlineToast(true);
      const timer = setTimeout(() => {
        setShowOnlineToast(false);
      }, 4000);
      return () => clearTimeout(timer);
    }
  }, [isOnline]);

  if (!isOnline) {
    return (
      <div className="bg-amber-500/15 border-b border-amber-500/20 text-amber-600 dark:text-amber-400 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 animate-in slide-in-from-top duration-300">
        <WifiOff className="w-4 h-4 animate-pulse" />
        <span>Working Offline — Changes will sync automatically when reconnected.</span>
      </div>
    );
  }

  if (showOnlineToast) {
    return (
      <div className="bg-emerald-500/15 border-b border-emerald-500/20 text-emerald-600 dark:text-emerald-400 px-4 py-2 text-xs font-semibold flex items-center justify-center gap-2 animate-in slide-in-from-top duration-300">
        <CheckCircle2 className="w-4 h-4" />
        <span>Back Online — Everything synced cleanly.</span>
      </div>
    );
  }

  return null;
}
