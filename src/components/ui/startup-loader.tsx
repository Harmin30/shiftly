"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useWorkJournalStore } from "@/lib/store";
import { Stethoscope } from "lucide-react";

const LAST_ACTIVE_KEY = "shiftly_last_active_timestamp";
const COLD_START_THRESHOLD_MS = 15 * 60 * 1000; // 15 minutes idle = genuine cold launch

function checkIsReloadOrRecentActivity(): boolean {
  if (typeof window === "undefined") return true;

  // 1. Browser Performance Navigation API: detect hard F5 / CMD+R reload
  try {
    const navEntries = performance.getEntriesByType("navigation") as PerformanceNavigationTiming[];
    if (navEntries.length > 0 && navEntries[0].type === "reload") {
      return true;
    }
  } catch {
    // fallback
  }

  // 2. LocalStorage timestamp check: active within last 15 minutes
  try {
    const lastActive = localStorage.getItem(LAST_ACTIVE_KEY);
    if (lastActive) {
      const lastActiveMs = parseInt(lastActive, 10);
      if (!isNaN(lastActiveMs) && Date.now() - lastActiveMs < COLD_START_THRESHOLD_MS) {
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
  const [targetProgress, setTargetProgress] = useState(() => (isColdStart ? 20 : 0));
  const [statusMessage, setStatusMessage] = useState("Initializing application...");
  const mountTimeRef = useRef<number>(0);

  // 1. Cold-start activity tracking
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

    let timer: NodeJS.Timeout;

    // Journey A — Unauthenticated Visitor / Login Page:
    // Display branded Launch Loader without workspace/sync messages
    if (isUnauthenticated || isLoginPage) {
      timer = setTimeout(() => {
        setStatusMessage("Welcome to Shiftly...");
        setTargetProgress(100);
      }, 0);
      return () => clearTimeout(timer);
    }

    // Journey B — Authenticated User:
    // Display workspace restoration & sync milestones
    queueMicrotask(() => {
      if (isHydrated && !isInitialSyncComplete) {
        setStatusMessage("Restoring local shift workspace...");
        setTargetProgress(50);
      } else if (isHydrated && isInitialSyncComplete) {
        const activeShift = data.shifts.find((s) => s.status === "active");
        const primaryDept =
          data.preferences.departments?.find((d) => d.isPrimary)?.name ||
          data.preferences.departments?.[0]?.name;

        if (activeShift) {
          setStatusMessage(`Active Shift: ${activeShift.department}`);
        } else if (primaryDept) {
          setStatusMessage(`Ready: ${primaryDept}`);
        } else {
          setStatusMessage("Workspace ready");
        }
        setTargetProgress(100);
      }
    });
  }, [
    isColdStart,
    isDismissed,
    isUnauthenticated,
    isLoginPage,
    isHydrated,
    isInitialSyncComplete,
    data,
    targetProgress,
  ]);

  // 3. Smooth progress bar animation engine & auto-dismissal
  useEffect(() => {
    if (!isColdStart || isDismissed) return;

    const interval = setInterval(() => {
      setProgress((prev) => {
        if (prev < targetProgress) {
          const step = Math.max(1, Math.ceil((targetProgress - prev) / 4));
          const next = prev + step;

          if (next >= 100) {
            // Guarantee minimum visible splash duration (800ms) for cold start feel
            const elapsed = Date.now() - mountTimeRef.current;
            const remaining = Math.max(0, 800 - elapsed);

            setTimeout(() => {
              setIsFadingOut(true);
              setTimeout(() => {
                setIsDismissed(true);
              }, 300);
            }, remaining);

            return 100;
          }
          return next;
        }
        return prev;
      });
    }, 30);

    return () => clearInterval(interval);
  }, [isColdStart, isDismissed, targetProgress]);

  // Render children immediately if not a cold launch or already dismissed
  if (isDismissed || !isColdStart) {
    return <>{children}</>;
  }

  return (
    <>
      <div
        className={`fixed inset-0 z-[9999] flex flex-col items-center justify-center bg-background transition-opacity duration-300 ${
          isFadingOut ? "opacity-0 pointer-events-none" : "opacity-100"
        }`}
      >
        <div className="w-full max-w-sm px-6 text-center space-y-6 animate-in fade-in-0 zoom-in-95 duration-200">
          {/* Logo & Icon Badge */}
          <div className="flex items-center justify-center gap-3">
            <div className="h-12 w-12 rounded-2xl bg-primary flex items-center justify-center text-primary-foreground shadow-md">
              <Stethoscope className="h-6 w-6" />
            </div>
            <div className="text-left">
              <span className="text-2xl font-black tracking-tight text-foreground block leading-none">
                Shiftly
              </span>
              <span className="text-[10px] font-bold tracking-widest uppercase text-muted-foreground block pt-1">
                Workforce OS
              </span>
            </div>
          </div>

          {/* Progress Bar Container */}
          <div className="space-y-2 pt-4">
            <div className="h-2 w-full rounded-full bg-muted/60 overflow-hidden p-0.5">
              <div
                className="h-full rounded-full bg-primary transition-all duration-150 ease-out"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="flex items-center justify-between text-xs font-mono font-bold text-muted-foreground pt-1">
              <span className="truncate pr-2">{statusMessage}</span>
              <span className="text-foreground shrink-0">{progress}%</span>
            </div>
          </div>
        </div>
      </div>
      {/* Hide children behind splash until loader is fading out */}
      <div className={isDismissed ? "" : "invisible"}>{children}</div>
    </>
  );
}
