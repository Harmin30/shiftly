"use client";

import { useState, useEffect, useRef } from "react";
import { Clock, Sparkles } from "lucide-react";
import { useMounted } from "@/hooks/use-mounted";
import { useWorkJournalStore } from "@/lib/store";
import { cn } from "@/lib/utils";

// Inactivity threshold: 3 minutes
const INACTIVITY_THRESHOLD_MS = 3 * 60 * 1000;
const LAST_ACTIVE_KEY = "shiftly_last_active_time";

export function StartupLoader({ children }: { children: React.ReactNode }) {
  const mounted = useMounted();
  const { isHydrated, isInitialSyncComplete, data } = useWorkJournalStore();

  // null = not yet evaluated; false = quick reopen; true = cold launch
  const [isColdStart, setIsColdStart] = useState<boolean | null>(null);
  const [isDismissed, setIsDismissed] = useState(false);
  const [isFadingOut, setIsFadingOut] = useState(false);

  // Progress state
  const [progress, setProgress] = useState(0);
  const [targetProgress, setTargetProgress] = useState(0);
  const [statusMessage, setStatusMessage] = useState("Preparing workspace...");

  const isTransitioningRef = useRef(false);

  // ─── 1. Cold-start detection ──────────────────────────────────────────────
  // Runs only on the client after hydration (inside useEffect).
  // Never runs during SSR — keeps server/client renders identical.
  useEffect(() => {
    const lastActiveStr = localStorage.getItem(LAST_ACTIVE_KEY);
    const now = Date.now();

    let cold = true;
    if (lastActiveStr) {
      const lastActive = parseInt(lastActiveStr, 10);
      if (!isNaN(lastActive) && now - lastActive < INACTIVITY_THRESHOLD_MS) {
        cold = false;
      }
    }

    const channel = new MessageChannel();
    channel.port1.onmessage = () => {
      if (!cold) {
        setIsColdStart(false);
        setIsDismissed(true);
      } else {
        setIsColdStart(true);
        setTargetProgress(20);
      }
      channel.port1.close();
    };
    channel.port2.postMessage(null);

    // Keep the activity timestamp fresh so subsequent opens know not to cold-start
    const updateActivity = () => {
      try {
        localStorage.setItem(LAST_ACTIVE_KEY, Date.now().toString());
      } catch {
        // ignore quota errors
      }
    };

    updateActivity();
    window.addEventListener("beforeunload", updateActivity);
    const handleVisibility = () => {
      if (document.visibilityState === "hidden") updateActivity();
    };
    window.addEventListener("visibilitychange", handleVisibility);
    const activityInterval = setInterval(updateActivity, 30_000);

    return () => {
      channel.port1.close();
      channel.port2.close();
      window.removeEventListener("beforeunload", updateActivity);
      window.removeEventListener("visibilitychange", handleVisibility);
      clearInterval(activityInterval);
    };
  }, []);

  // ─── 2. Startup initialization coordinator ────────────────────────────────
  // Advances stage targets only when corresponding real work is done.
  // Stages run in strict order; each requires the previous target to be reached.
  useEffect(() => {
    if (isColdStart !== true || isDismissed) return;

    const frame = requestAnimationFrame(() => {
      // Stage 1: local store hydration (0 → 20%)
      if (isHydrated && targetProgress < 20) {
        setTargetProgress(20);
        setStatusMessage("Preparing workspace...");
        return;
      }

      // Stage 2: cloud sync in progress (20 → 60%)
      if (isHydrated && !isInitialSyncComplete && targetProgress >= 20 && targetProgress < 60) {
        setTargetProgress(60);
        setStatusMessage("Syncing your shifts...");
        return;
      }

      // Stage 3: sync complete, schedule state ready (60 → 90%)
      if (isHydrated && isInitialSyncComplete && targetProgress >= 60 && targetProgress < 90) {
        setTargetProgress(90);
        setStatusMessage("Updating today's schedule...");
        return;
      }

      // Stage 4: workspace ready (90 → 100%)
      if (isHydrated && isInitialSyncComplete && Boolean(data) && targetProgress >= 90 && targetProgress < 100) {
        setTargetProgress(100);
        setStatusMessage("Workspace ready");
      }
    });

    return () => cancelAnimationFrame(frame);
  }, [isColdStart, isHydrated, isInitialSyncComplete, data, targetProgress, isDismissed]);

  // ─── 3. Smooth progress animation ────────────────────────────────────────
  useEffect(() => {
    if (isColdStart !== true || isDismissed) return;

    const interval = setInterval(() => {
      setProgress((curr) => {
        if (curr >= targetProgress) return curr;
        const diff = targetProgress - curr;
        const step = Math.max(1, Math.ceil(diff / 4));
        return Math.min(100, curr + step);
      });
    }, 20);

    return () => clearInterval(interval);
  }, [isColdStart, isDismissed, targetProgress]);

  // ─── 4. Dismissal sequence ────────────────────────────────────────────────
  // Hold at 100% for 250 ms, then fade over 300 ms.
  useEffect(() => {
    if (isColdStart !== true || isDismissed || isTransitioningRef.current) return;

    if (progress >= 100 && targetProgress >= 100) {
      isTransitioningRef.current = true;

      const holdTimer = setTimeout(() => {
        setIsFadingOut(true);
        setTimeout(() => setIsDismissed(true), 300);
      }, 250);

      return () => clearTimeout(holdTimer);
    }
  }, [isColdStart, progress, targetProgress, isDismissed]);

  // ─── Render ───────────────────────────────────────────────────────────────
  //
  // IMPORTANT: We render {children} unconditionally and without any wrapper
  // that would differ between server and client. The loader overlay is
  // position:fixed so it covers the viewport without touching children's DOM.
  //
  // This guarantees the server-rendered HTML is identical to the client's
  // initial render — zero hydration mismatch.
  //
  // The overlay is only added *after* mount (mounted === true), so it never
  // appears in SSR output at all.

  const showOverlay = mounted && isColdStart === true && !isDismissed;

  return (
    <>
      {children}

      {showOverlay && (
        <div
          className={cn(
            "fixed inset-0 z-[100] flex flex-col items-center justify-center bg-slate-950 text-white p-6 transition-all duration-300 ease-out select-none",
            isFadingOut ? "opacity-0 scale-105 pointer-events-none" : "opacity-100 scale-100"
          )}
        >
          {/* Ambient glow */}
          <div className="absolute h-72 w-72 rounded-full bg-cyan-500/15 blur-3xl pointer-events-none animate-pulse" />

          <div className="relative z-10 flex flex-col items-center space-y-6 text-center">
            {/* Brand logo */}
            <div className="relative flex items-center justify-center h-20 w-20 rounded-3xl bg-gradient-to-tr from-cyan-500 via-blue-600 to-indigo-600 p-0.5 shadow-xl shadow-cyan-500/20">
              <div className="h-full w-full rounded-[22px] bg-slate-950 flex items-center justify-center">
                <Clock className="h-10 w-10 text-cyan-400 animate-spin-slow" />
              </div>
            </div>

            {/* Wordmark */}
            <div className="space-y-1">
              <h1 className="text-3xl font-black tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent font-mono">
                Shiftly
              </h1>
              <p className="text-[10px] font-bold uppercase tracking-widest text-cyan-400/90">
                Workforce OS
              </p>
            </div>

            {/* Stage status & progress */}
            <div className="pt-4 flex flex-col items-center space-y-2">
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-xs font-mono text-slate-300 shadow-inner">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400 animate-pulse shrink-0" />
                <span>{statusMessage}</span>
              </div>

              <div className="w-40 h-1 bg-slate-800/80 rounded-full overflow-hidden mt-2">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 rounded-full transition-all duration-150 ease-out"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
