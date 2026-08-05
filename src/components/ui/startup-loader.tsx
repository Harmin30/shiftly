"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { Clock, Sparkles } from "lucide-react";
import { useWorkJournalStore } from "@/lib/store";
import { cn } from "@/lib/utils";

const INACTIVITY_THRESHOLD_MS = 3 * 60 * 1000; // 3 minutes
const LAST_ACTIVE_KEY = "shiftly_last_active_time";
const MIN_LAUNCH_DURATION_MS = 1800; // 1.8s premium branding duration for first-time / logged-out launch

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
  const { isHydrated, isInitialSyncComplete, data } = useWorkJournalStore();

  const isUnauthenticated = sessionStatus === "unauthenticated";
  const isLoginPage = pathname === "/login";

  // Bypassed by default for simple reloads / recent activity; activated for cold launch
  // Use lazy initializers to avoid synchronous setState in effects
  const [isColdStart] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return !checkIsReloadOrRecentActivity();
  });
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === "undefined") return true;
    return checkIsReloadOrRecentActivity();
  });
  const [isFadingOut, setIsFadingOut] = useState<boolean>(false);

  const [progress, setProgress] = useState(0);
  const [targetProgress, setTargetProgress] = useState(() => {
    if (typeof window === "undefined") return 0;
    return !checkIsReloadOrRecentActivity() ? 20 : 0;
  });
  const [statusMessage, setStatusMessage] = useState("Welcome to Shiftly...");

  const isTransitioningRef = useRef(false);
  const mountTimeRef = useRef<number>(0);

  // 1. Cold-start activity tracking post-hydration (detection moved to lazy initializers above)
  useEffect(() => {
    mountTimeRef.current = Date.now();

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

  // 2. Journey A vs Journey B Status Message & Milestone Progress Coordinator
  useEffect(() => {
    if (!isColdStart || isDismissed) return;

    // Journey A — Unauthenticated Visitor / Login Page:
    // Display branded Launch Loader without workspace/sync messages
    if (isUnauthenticated || isLoginPage) {
      // Use requestAnimationFrame to avoid synchronous setState in effect body
      requestAnimationFrame(() => {
        setStatusMessage("Welcome to Shiftly...");
        setTargetProgress(100);
      });
      return;
    }

    // Journey B — Authenticated User:
    // Display workspace restoration & sync milestones
    requestAnimationFrame(() => {
      if (isHydrated && targetProgress < 20) {
        setTargetProgress(20);
        setStatusMessage("Preparing workspace...");
      } else if (isHydrated && !isInitialSyncComplete && targetProgress >= 20 && targetProgress < 60) {
        setTargetProgress(60);
        setStatusMessage("Syncing your shifts...");
      } else if (isHydrated && isInitialSyncComplete && targetProgress >= 60 && targetProgress < 90) {
        setTargetProgress(90);
        setStatusMessage("Updating today's schedule...");
      } else if (isHydrated && isInitialSyncComplete && Boolean(data) && targetProgress >= 90 && targetProgress < 100) {
        setTargetProgress(100);
        setStatusMessage("Workspace ready");
      }
    });
  }, [isColdStart, isDismissed, isUnauthenticated, isLoginPage, isHydrated, isInitialSyncComplete, data, targetProgress]);

  // 3. Smooth Progress Bar Animation
  useEffect(() => {
    if (!isColdStart || isDismissed) return;

    const interval = setInterval(() => {
      setProgress((curr) => {
        if (curr >= targetProgress) return curr;
        const diff = targetProgress - curr;
        const step = Math.max(1, Math.ceil(diff / 3));
        return Math.min(100, curr + step);
      });
    }, 16);

    return () => clearInterval(interval);
  }, [isColdStart, isDismissed, targetProgress]);

  // 4. Dismissal Sequence
  useEffect(() => {
    if (!isColdStart || isDismissed || isTransitioningRef.current) return;

    // For unauthenticated visitor reaching login page: maintain 1.8s branding duration & 300ms smooth fade
    if (isUnauthenticated || isLoginPage) {
      if (progress >= 100 && targetProgress >= 100) {
        isTransitioningRef.current = true;

        const elapsed = Date.now() - (mountTimeRef.current || Date.now());
        const remaining = Math.max(0, MIN_LAUNCH_DURATION_MS - elapsed);

        const holdTimer = setTimeout(() => {
          setIsFadingOut(true);
          setTimeout(() => setIsDismissed(true), 300);
        }, remaining);

        return () => clearTimeout(holdTimer);
      }
      return;
    }

    // For authenticated user: dismiss workspace loader immediately when sync completes
    if (isHydrated && isInitialSyncComplete && progress >= 100 && targetProgress >= 100) {
      isTransitioningRef.current = true;

      const holdTimer = setTimeout(() => {
        setIsFadingOut(true);
        setTimeout(() => setIsDismissed(true), 250);
      }, 150);

      return () => clearTimeout(holdTimer);
    }
  }, [isColdStart, isHydrated, isInitialSyncComplete, progress, targetProgress, isDismissed, isUnauthenticated, isLoginPage]);

  const showOverlay = isColdStart && !isDismissed;

  return (
    <>
      {children}

      {showOverlay && (
        <div
          className={cn(
            "fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-slate-950 text-white p-6 transition-all duration-300 ease-out select-none",
            isFadingOut ? "opacity-0 scale-105 pointer-events-none" : "opacity-100 scale-100"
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
