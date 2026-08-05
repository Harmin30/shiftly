"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Clock, Sparkles } from "lucide-react";
import { useWorkJournalStore } from "@/lib/store";
import { cn } from "@/lib/utils";

import { StartupLogger } from "@/lib/utils/startup-logger";

const INACTIVITY_THRESHOLD_MS = 3 * 60 * 1000; // 3 minutes
const LAST_ACTIVE_KEY = "shiftly_last_active_time";

/**
 * Grace period before mounting the startup loader overlay.
 * If hydration completes within this window, the loader never appears.
 * This eliminates the brief flash on fast devices while preserving
 * the branded loader experience on slower startups.
 */
const LOADER_THRESHOLD_MS = 220;

/**
 * Robust browser check to detect simple reloads (Cmd+R, F5, Dev Fast Refresh)
 * or recent activity vs genuine cold startup.
 */
function checkIsReloadOrRecentActivity(): boolean {
  if (typeof window === "undefined") return false;

  if (window.performance && window.performance.getEntriesByType) {
    const navEntries = window.performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (navEntries && navEntries.length > 0) {
      const navType = navEntries[0].type;
      if (navType === "reload" || navType === "back_forward") {
        return true;
      }
    }
  }

  try {
    const lastActiveStr = localStorage.getItem(LAST_ACTIVE_KEY);
    if (lastActiveStr) {
      const lastActive = parseInt(lastActiveStr, 10);
      if (!isNaN(lastActive) && Date.now() - lastActive < INACTIVITY_THRESHOLD_MS) {
        return true;
      }
    }
  } catch {
    // ignore quota errors
  }

  return false;
}

export function StartupLoader({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status: sessionStatus } = useSession();
  const { isHydrated } = useWorkJournalStore();

  const isUnauthenticated = sessionStatus === "unauthenticated";
  const isLoginPage = pathname === "/login";

  // Mark Auth restored timing
  useEffect(() => {
    if (sessionStatus !== "loading") {
      StartupLogger.markAuthRestored();
    }
  }, [sessionStatus]);

  // Bypassed by default for simple reloads / recent activity; activated for cold launch
  const [isColdStart] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return !checkIsReloadOrRecentActivity();
  });

  // --- Hysteresis Guard State ---
  // The loader is NOT mounted immediately. Instead, a threshold timer runs.
  // If hydration wins the race, the loader never mounts (no flash).
  // If the timer fires first, the loader fades in for the slow-startup path.
  const [shouldShowLoader, setShouldShowLoader] = useState<boolean>(false);
  const [isFadingIn, setIsFadingIn] = useState<boolean>(false);
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return checkIsReloadOrRecentActivity();
  });

  const thresholdTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Ref tracks latest readiness so the threshold timer callback can check it
  const isReadyRef = useRef<boolean>(false);

  // Compute readiness during render for derived states
  const isReady = isHydrated || isUnauthenticated || isLoginPage;

  // Sync the ref in an effect — the timer callback reads it asynchronously
  useEffect(() => {
    isReadyRef.current = isReady;
  }, [isReady]);

  // Derived states — no effects needed for these
  const showOverlay = isColdStart && shouldShowLoader && !isDismissed;
  const isFadingOut = showOverlay && isReady;

  // 1. Cold-start activity tracking
  useEffect(() => {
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
      window.removeEventListener("beforeunload", updateActivity);
      window.removeEventListener("visibilitychange", handleVisibility);
      clearInterval(activityInterval);
    };
  }, []);

  // 2. Cancelable Threshold Timer: Only mount the loader if hydration takes too long
  useEffect(() => {
    if (!isColdStart || isDismissed) return;

    thresholdTimerRef.current = setTimeout(() => {
      thresholdTimerRef.current = null;
      // If readiness arrived before the timer, skip mounting the loader entirely
      if (isReadyRef.current) return;
      // Hydration didn't complete in time — mount and fade in the loader
      setShouldShowLoader(true);
      // Start invisible, then fade in on next frame for smooth entrance
      requestAnimationFrame(() => {
        setIsFadingIn(true);
      });
    }, LOADER_THRESHOLD_MS);

    return () => {
      if (thresholdTimerRef.current) {
        clearTimeout(thresholdTimerRef.current);
        thresholdTimerRef.current = null;
      }
    };
  }, [isColdStart, isDismissed]);

  // 3. Fade-out completion: once readiness triggers fade-out, dismiss after the CSS transition
  useEffect(() => {
    if (!isFadingOut) return;
    const fadeTimer = setTimeout(() => setIsDismissed(true), 300);
    return () => clearTimeout(fadeTimer);
  }, [isFadingOut]);

  return (
    <>
      {children}

      {showOverlay && (
        <div
          className={cn(
            "fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-950 text-white p-6 transition-all duration-300 ease-out select-none",
            isFadingOut
              ? "opacity-0 scale-105 pointer-events-none"
              : isFadingIn
                ? "opacity-100 scale-100"
                : "opacity-0 scale-100"
          )}
          style={{
            paddingTop: "calc(1.5rem + var(--sat))",
            paddingBottom: "calc(1.5rem + var(--sab))",
          }}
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

            {/* Stage status */}
            <div className="pt-4 flex flex-col items-center space-y-2">
              <div className="flex items-center gap-2 px-4 py-1.5 rounded-full bg-slate-900/90 border border-slate-800 text-xs font-mono text-slate-300 shadow-inner">
                <Sparkles className="h-3.5 w-3.5 text-cyan-400 animate-pulse shrink-0" />
                <span>Launching...</span>
              </div>

              <div className="w-40 h-1 bg-slate-800/80 rounded-full overflow-hidden mt-2">
                <div className="h-full bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500 rounded-full animate-pulse w-full" />
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

