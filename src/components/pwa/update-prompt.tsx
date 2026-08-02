"use client";

import { useSWUpdate } from "@/hooks/use-sw-update";
import { Sparkles, RefreshCw, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UpdatePrompt() {
  const { updateAvailable, isUpdating, activateUpdate, dismissUpdate } = useSWUpdate();

  if (!updateAvailable) return null;

  return (
    <div
      aria-live="polite"
      className="fixed inset-x-0 bottom-0 z-[150] p-4 sm:p-6 pointer-events-none flex justify-center animate-in slide-in-from-bottom-6 duration-300 ease-out"
      style={{ paddingBottom: "max(16px, env(safe-area-inset-bottom, 16px))" }}
    >
      <div className="pointer-events-auto w-full max-w-md bg-card/95 border border-border/80 rounded-3xl p-5 shadow-2xl backdrop-blur-xl space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-2xl bg-primary/10 text-primary border border-primary/20 shrink-0">
              <Sparkles className="w-5 h-5 animate-pulse" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Update Available</h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                A new version of Shiftly is ready with improvements and bug fixes.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={dismissUpdate}
            className="p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors shrink-0 cursor-pointer"
            aria-label="Dismiss update"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="flex items-center justify-end gap-2.5 pt-1">
          <Button
            type="button"
            variant="ghost"
            onClick={dismissUpdate}
            disabled={isUpdating}
            className="h-10 px-4 rounded-xl text-xs font-semibold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Later
          </Button>
          <Button
            type="button"
            onClick={activateUpdate}
            disabled={isUpdating}
            className="h-10 px-5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 gap-2 cursor-pointer shadow-sm"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isUpdating ? "animate-spin" : ""}`} />
            <span>{isUpdating ? "Updating..." : "Update Now"}</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
