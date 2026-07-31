"use client";

import { useSWUpdate } from "@/hooks/use-sw-update";
import { RefreshCw, Sparkles, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export function UpdatePrompt() {
  const { updateAvailable, activateUpdate, dismissUpdate } = useSWUpdate();

  if (!updateAvailable) return null;

  return (
    <div className="fixed bottom-6 right-6 z-50 animate-in slide-in-from-bottom-5 duration-300">
      <div className="bg-slate-900/95 border border-slate-800 p-4 rounded-2xl shadow-2xl backdrop-blur-xl flex items-center gap-3 text-slate-100 max-w-sm">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <Sparkles className="w-5 h-5 animate-pulse" />
        </div>

        <div className="flex-1 space-y-1">
          <div className="font-bold text-xs text-white">Shiftly Update Ready</div>
          <p className="text-xs text-slate-400">A new version of Shiftly is available.</p>

          <div className="pt-1 flex items-center gap-2">
            <Button
              onClick={activateUpdate}
              size="sm"
              className="h-7 text-xs bg-cyan-600 hover:bg-cyan-500 text-white font-medium gap-1 px-3"
            >
              <RefreshCw className="w-3 h-3" />
              Update Now
            </Button>
            <Button
              onClick={dismissUpdate}
              size="sm"
              variant="ghost"
              className="h-7 text-xs text-slate-400 hover:text-white px-2"
            >
              Later
            </Button>
          </div>
        </div>

        <button
          onClick={dismissUpdate}
          className="text-slate-500 hover:text-slate-300 p-1"
          aria-label="Close prompt"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
