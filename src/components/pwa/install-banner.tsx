"use client";

import { useInstallPrompt } from "@/hooks/use-install-prompt";
import { Download, X, Smartphone, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";

export function InstallBanner() {
  const { shouldShowPrompt, triggerInstall, dismissPrompt } = useInstallPrompt();

  if (!shouldShowPrompt) return null;

  return (
    <div className="fixed bottom-20 sm:bottom-6 left-4 right-4 sm:left-auto sm:right-6 sm:max-w-md z-50 animate-in slide-in-from-bottom-5 duration-300">
      <div className="bg-slate-900/95 border border-slate-800 p-4 rounded-2xl shadow-2xl backdrop-blur-xl flex items-start gap-3 text-slate-100">
        <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-cyan-500/10 border border-cyan-500/20 text-cyan-400">
          <Smartphone className="w-5 h-5" />
        </div>

        <div className="flex-1 space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-sm text-white">
            <span>Install Shiftly OS</span>
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
          </div>
          <p className="text-xs text-slate-400 leading-snug">
            Add Shiftly to your Home Screen for instant offline hospital shift access.
          </p>

          <div className="pt-2 flex items-center gap-2">
            <Button
              onClick={triggerInstall}
              size="sm"
              className="h-8 bg-cyan-600 hover:bg-cyan-500 text-white font-medium text-xs gap-1.5 shadow-md shadow-cyan-600/20 px-3"
            >
              <Download className="w-3.5 h-3.5" />
              Install App
            </Button>
            <Button
              onClick={dismissPrompt}
              size="sm"
              variant="ghost"
              className="h-8 text-xs text-slate-400 hover:text-white hover:bg-slate-800 px-2.5"
            >
              Not now
            </Button>
          </div>
        </div>

        <button
          onClick={dismissPrompt}
          className="text-slate-500 hover:text-slate-300 p-1 rounded-lg hover:bg-slate-800 transition-colors"
          aria-label="Dismiss banner"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
