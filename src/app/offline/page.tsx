"use client";

import Link from "next/link";
import { WifiOff, RotateCcw, Home, ShieldAlert } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function OfflinePage() {
  const handleRetry = () => {
    if (typeof window !== "undefined") {
      window.location.reload();
    }
  };

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full space-y-6 bg-slate-900/90 border border-slate-800 p-8 rounded-2xl shadow-2xl backdrop-blur-xl">
        <div className="relative mx-auto w-20 h-20 rounded-2xl bg-cyan-500/10 border border-cyan-500/30 flex items-center justify-center">
          <WifiOff className="w-10 h-10 text-cyan-400 animate-pulse" />
          <div className="absolute -bottom-1 -right-1 bg-amber-500/20 border border-amber-500/40 rounded-full p-1">
            <ShieldAlert className="w-4 h-4 text-amber-400" />
          </div>
        </div>

        <div className="space-y-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-500/10 text-amber-400 border border-amber-500/20">
            Hospital Connection Interrupted
          </span>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            No Internet Connection
          </h1>
          <p className="text-slate-400 text-sm leading-relaxed">
            Shiftly is currently in offline mode. You can still access your previously loaded shifts, calendar, and doctor profile.
          </p>
        </div>

        <div className="pt-2 flex flex-col sm:flex-row gap-3">
          <Button
            onClick={handleRetry}
            className="flex-1 bg-cyan-600 hover:bg-cyan-500 text-white font-medium gap-2 shadow-lg shadow-cyan-600/20"
          >
            <RotateCcw className="w-4 h-4" />
            Retry Connection
          </Button>

          <Button
            asChild
            variant="outline"
            className="flex-1 border-slate-700 text-slate-300 hover:bg-slate-800 hover:text-white gap-2"
          >
            <Link href="/home">
              <Home className="w-4 h-4" />
              Go Home
            </Link>
          </Button>
        </div>

        <div className="border-t border-slate-800/80 pt-4 text-xs text-slate-500">
          Shiftly OS v2 • Offline Healthcare Workspace
        </div>
      </div>
    </div>
  );
}
