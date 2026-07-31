"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Smartphone, HardDrive, Trash2, CheckCircle2, Globe, RefreshCw } from "lucide-react";
import { clearOfflineDataOnLogout } from "@/lib/pwa/cache-cleanup";
import { useToast } from "@/components/ui/toast";

export function PWAStatusCard() {
  const { toast } = useToast();
  const [isStandalone] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [lastSync] = useState<string>(() => {
    if (typeof window === "undefined") return "Just now";
    return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  });
  const [isClearing, setIsClearing] = useState<boolean>(false);

  const handleClearCache = async () => {
    setIsClearing(true);
    await clearOfflineDataOnLogout();
    setIsClearing(false);
    toast("Offline Storage Cleared", {
      description: "Local shifts and SW cache have been wiped successfully.",
      type: "success",
    });
  };

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-base font-semibold">
          <Smartphone className="w-4 h-4 text-cyan-500" />
          PWA & Offline System Status
        </CardTitle>
        <CardDescription>
          Production system version and offline hospital storage diagnostics
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4 text-sm">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1">
            <div className="text-xs text-muted-foreground font-medium">App Version</div>
            <div className="font-bold text-foreground">Shiftly OS v2.0.0</div>
          </div>

          <div className="p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1">
            <div className="text-xs text-muted-foreground font-medium">Installation Mode</div>
            <div className="font-semibold flex items-center gap-1.5 text-foreground">
              {isStandalone ? (
                <>
                  <CheckCircle2 className="w-4 h-4 text-emerald-500" />
                  Standalone App
                </>
              ) : (
                <>
                  <Globe className="w-4 h-4 text-cyan-500" />
                  Web Browser
                </>
              )}
            </div>
          </div>

          <div className="p-3 rounded-xl bg-muted/40 border border-border/40 space-y-1">
            <div className="text-xs text-muted-foreground font-medium">Last Sync</div>
            <div className="font-semibold text-foreground flex items-center gap-1.5">
              <HardDrive className="w-3.5 h-3.5 text-cyan-500" />
              {lastSync}
            </div>
          </div>
        </div>

        <div className="pt-2 flex items-center justify-between border-t border-border/40">
          <div className="text-xs text-muted-foreground">
            Clear locally stored hospital shifts and offline data
          </div>
          <Button
            onClick={handleClearCache}
            disabled={isClearing}
            variant="outline"
            size="sm"
            className="text-xs text-red-600 hover:text-red-700 hover:bg-red-500/10 border-red-200 dark:border-red-900 gap-1.5"
          >
            {isClearing ? (
              <RefreshCw className="w-3.5 h-3.5 animate-spin" />
            ) : (
              <Trash2 className="w-3.5 h-3.5" />
            )}
            Clear Offline Cache
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
