"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Smartphone, Trash2, RefreshCw, AlertTriangle, X } from "lucide-react";
import { clearOfflineDataOnLogout } from "@/lib/pwa/cache-cleanup";
import { useToast } from "@/components/ui/toast";
import { useNotificationStore } from "@/lib/pwa/notification-store";

export function PWAStatusCard() {
  const { toast } = useToast();
  const { isSwReady, permission, subscription } = useNotificationStore();
  // SSR-safe: initialize to deterministic defaults so server & client HTML match
  const [isStandalone, setIsStandalone] = useState<boolean>(false);
  const [lastSync, setLastSync] = useState<string | null>(null);
  const [isClearing, setIsClearing] = useState<boolean>(false);
  const [showConfirmModal, setShowConfirmModal] = useState<boolean>(false);

  // Subscribe to display-mode changes — setState called in listener callback, not synchronously
  useEffect(() => {
    const mq = window.matchMedia("(display-mode: standalone)");
    const update = (e: MediaQueryListEvent | MediaQueryList) => {
      const standalone = e.matches || (window.navigator as unknown as { standalone?: boolean }).standalone === true;
      setIsStandalone(standalone);
    };
    update(mq); // initial read via the listener pattern (mq itself is MediaQueryList which has .matches)
    mq.addEventListener("change", update);
    return () => mq.removeEventListener("change", update);
  }, []);

  // Capture mount time after hydration — deferred so it doesn't run synchronously in the effect body
  useEffect(() => {
    const id = setTimeout(
      () => setLastSync(new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })),
      0
    );
    return () => clearTimeout(id);
  }, []);

  const handleClearData = async () => {
    setShowConfirmModal(false);
    setIsClearing(true);
    await clearOfflineDataOnLogout();
    setIsClearing(false);
    toast("Offline data cleared", { type: "success" });
  };

  return (
    <>
      <Card className="rounded-3xl border border-border/60 shadow-xs overflow-hidden">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base font-bold">
            <Smartphone className="w-4 h-4 text-primary" />
            App & System Status
          </CardTitle>
          <CardDescription className="text-xs">
            App status, push notification services, and local offline storage
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4 text-sm">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 rounded-2xl bg-muted/40 border border-border/40 space-y-1">
              <div className="text-[11px] text-muted-foreground font-medium">Service Worker</div>
              <div className="font-semibold text-xs flex items-center gap-1.5 text-foreground">
                <span className={`w-2 h-2 rounded-full shrink-0 ${isSwReady ? "bg-emerald-500" : "bg-amber-500"}`} />
                {isSwReady ? "Active" : "Registering"}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/40 space-y-1">
              <div className="text-[11px] text-muted-foreground font-medium">Browser Permission</div>
              <div className="font-semibold text-xs flex items-center gap-1.5 text-foreground capitalize">
                <span className={`w-2 h-2 rounded-full shrink-0 ${permission === "granted" ? "bg-emerald-500" : "bg-amber-500"}`} />
                {permission}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/40 space-y-1">
              <div className="text-[11px] text-muted-foreground font-medium">Push Subscription</div>
              <div className="font-semibold text-xs flex items-center gap-1.5 text-foreground">
                <span className={`w-2 h-2 rounded-full shrink-0 ${subscription ? "bg-emerald-500" : "bg-amber-500"}`} />
                {subscription ? "Registered" : "Pending"}
              </div>
            </div>

            <div className="p-3 rounded-2xl bg-muted/40 border border-border/40 space-y-1">
              <div className="text-[11px] text-muted-foreground font-medium">Server Sync</div>
              <div className="font-semibold text-xs flex items-center gap-1.5 text-foreground">
                <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                Connected
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-[11px] text-muted-foreground px-1 pt-0.5">
            <span>Mode: {isStandalone ? "Installed PWA" : "Browser Web App"}</span>
            <span>Last Sync: {lastSync ?? "—"}</span>
          </div>

          <div className="pt-3 border-t border-border/40 space-y-2">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
              <div className="text-xs text-muted-foreground max-w-sm">
                Removes locally stored offline data from this device only. This does not delete your account or cloud data.
              </div>
              <Button
                onClick={() => setShowConfirmModal(true)}
                disabled={isClearing}
                variant="outline"
                size="sm"
                className="text-xs text-rose-600 dark:text-rose-400 hover:text-rose-700 hover:bg-rose-500/10 border-rose-200 dark:border-rose-900 rounded-xl gap-1.5 shrink-0"
              >
                {isClearing ? (
                  <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Trash2 className="w-3.5 h-3.5" />
                )}
                Clear Offline Data
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Confirmation Modal */}
      {showConfirmModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in-0">
          <div className="w-full max-w-md bg-card rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400">
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-foreground">Clear Offline Data?</h3>
                  <p className="text-xs text-muted-foreground mt-0.5">Device storage action</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowConfirmModal(false)}
                className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-muted-foreground leading-relaxed">
              This removes downloaded offline information from this device. Your account and synced shifts remain safe.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setShowConfirmModal(false)}
                className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Cancel
              </Button>
              <Button
                type="button"
                onClick={handleClearData}
                className="h-10 px-5 rounded-xl text-xs font-semibold bg-rose-600 text-white hover:bg-rose-700 cursor-pointer"
              >
                Clear
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
