"use client";

import { useWorkJournalStore, type SyncState } from "@/lib/store/work-journal-store";
import { useNetworkStatus } from "@/hooks/use-network-status";
import { useMounted } from "@/hooks/use-mounted";
import { RefreshCw, Check, Zap, Cloud, AlertTriangle } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";

export function SyncStatusBadge() {
  const mounted = useMounted();
  const { syncStatus, isInitialSyncComplete } = useWorkJournalStore();
  const { isOnline } = useNetworkStatus();

  // Do not render until:
  //  (a) the component has mounted on the client (eliminates framer-motion SSR mismatch), and
  //  (b) the initial startup sync has completed (the loader owns that phase).
  //
  // After these two conditions are met, the badge activates for all subsequent
  // syncs: network reconnection, background saves, etc.
  if (!mounted || !isInitialSyncComplete) return null;

  const currentStatus: SyncState = !isOnline ? "offline" : syncStatus;

  return (
    <AnimatePresence mode="wait">
      {currentStatus === "updating" && (
        <motion.div
          key="updating"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20 shrink-0 select-none shadow-2xs"
        >
          <Cloud className="h-3 w-3 animate-pulse text-primary shrink-0" />
          <span>Updating…</span>
        </motion.div>
      )}

      {currentStatus === "syncing" && (
        <motion.div
          key="syncing"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-primary/10 text-primary border border-primary/20 shrink-0 select-none shadow-2xs"
        >
          <RefreshCw className="h-3 w-3 animate-spin text-primary shrink-0" />
          <span>Syncing…</span>
        </motion.div>
      )}

      {currentStatus === "synced" && (
        <motion.div
          key="synced"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 shrink-0 select-none shadow-2xs"
        >
          <Check className="h-3 w-3 text-emerald-500 shrink-0" />
          <span>Up to date</span>
        </motion.div>
      )}

      {currentStatus === "error" && (
        <motion.div
          key="error"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-destructive/10 text-destructive border border-destructive/20 shrink-0 select-none shadow-2xs"
        >
          <AlertTriangle className="h-3 w-3 text-destructive shrink-0" />
          <span>Sync failed</span>
        </motion.div>
      )}

      {currentStatus === "offline" && (
        <motion.div
          key="offline"
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          exit={{ opacity: 0, scale: 0.94 }}
          transition={{ duration: 0.25, ease: "easeOut" }}
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 shrink-0 select-none shadow-2xs"
        >
          <Zap className="h-3 w-3 text-amber-500 shrink-0" />
          <span>Offline</span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
