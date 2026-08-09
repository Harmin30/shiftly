"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useWorkJournalStore } from "@/lib/store";
import { StartupLogger } from "@/lib/utils/startup-logger";

const INACTIVITY_THRESHOLD_MS = 3 * 60 * 1000; // 3 minutes
const LAST_ACTIVE_KEY = "shiftly_last_active_time";
const MIN_COLD_START_DURATION_MS = 1000; // Controlled cold-start presentation
const SAFETY_TIMEOUT_MS = 15_000; // 15s timeout before showing manual retry state

// Progress milestones — each represents a real startup phase boundary.
// The bar advances to the next target when that event actually fires,
// then decelerates asymptotically toward the ceiling while waiting.
const MILESTONE_REACT_MOUNTED  = 20;  // React has hydrated & component mounted
const MILESTONE_SESSION_DONE   = 55;  // NextAuth session resolved (any status)
const MILESTONE_STORE_HYDRATED = 88;  // Zustand store hydrated (data layer ready)
const MILESTONE_CEILING        = 92;  // Max while still waiting for isReady
const MILESTONE_COMPLETE       = 100; // isReady === true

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

/** Animate the #shiftly-progress-bar to a target percentage using rAF. */
function animateProgressTo(
  progressRef: React.MutableRefObject<number>,
  target: number,
  duration: number
) {
  const start = progressRef.current;
  const diff = target - start;
  if (diff <= 0) return;
  const startTime = performance.now();
  const bar = document.getElementById("shiftly-progress-bar");
  if (!bar) return;

  const step = (now: number) => {
    const t = Math.min(1, (now - startTime) / duration);
    // ease-out cubic
    const eased = 1 - Math.pow(1 - t, 3);
    const next = start + diff * eased;
    progressRef.current = next;
    bar.style.width = `${Math.min(100, next)}%`;
    if (t < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

export function StartupLoader({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { status: sessionStatus } = useSession();
  const { isHydrated } = useWorkJournalStore();

  const isUnauthenticated = sessionStatus === "unauthenticated";
  const isLoginPage = pathname === "/login";
  const isReady = isHydrated || isUnauthenticated || isLoginPage;

  const [isColdStart] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return !checkIsReloadOrRecentActivity();
  });

  const mountTimeRef = useRef<number>(0);
  const dismissedRef = useRef<boolean>(false);
  // Tracks the current progress value so concurrent animations don't race.
  // Initialised to 8 to match the CSS initial width.
  const progressRef = useRef<number>(8);

  useEffect(() => {
    mountTimeRef.current = Date.now();
  }, []);

  // Mark Auth restored timing
  useEffect(() => {
    if (sessionStatus !== "loading") {
      StartupLogger.markAuthRestored();
    }
  }, [sessionStatus]);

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

  // 2. Orchestrate HTML Loader Shell dismissal & cold/warm behavior
  useEffect(() => {
    if (typeof window === "undefined") return;
    const loaderEl = document.getElementById("shiftly-initial-loader");
    if (!loaderEl) return;

    // Warm start: Immediately hide the loader shell to prevent splash re-runs
    if (!isColdStart) {
      loaderEl.style.display = "none";
      dismissedRef.current = true;
      return;
    }

    // Cold start safety timeout: If app takes >15s to become ready, show retry button
    const safetyTimer = setTimeout(() => {
      if (!dismissedRef.current && !isReady) {
        const statusEl = document.getElementById("shiftly-status-text");
        const retryEl = document.getElementById("shiftly-retry-container");
        const retryBtn = document.getElementById("shiftly-retry-btn");
        if (statusEl) statusEl.textContent = "Taking longer than expected...";
        if (retryEl) retryEl.style.display = "block";
        if (retryBtn) retryBtn.onclick = () => window.location.reload();
      }
    }, SAFETY_TIMEOUT_MS);

    return () => clearTimeout(safetyTimer);
  }, [isColdStart, isReady]);

  // 3. Progress bar — milestone 1: React has mounted
  useEffect(() => {
    if (typeof window === "undefined" || !isColdStart) return;
    animateProgressTo(progressRef, MILESTONE_REACT_MOUNTED, 300);
  }, [isColdStart]); // intentionally runs only once at mount


  // 4. Progress bar — milestone 2: NextAuth session resolved
  useEffect(() => {
    if (!isColdStart || sessionStatus === "loading") return;
    if (progressRef.current < MILESTONE_SESSION_DONE) {
      animateProgressTo(progressRef, MILESTONE_SESSION_DONE, 500);
    }
  }, [isColdStart, sessionStatus]);

  // 5. Progress bar — milestone 3: Zustand store hydrated
  useEffect(() => {
    if (!isColdStart || !isHydrated) return;
    if (progressRef.current < MILESTONE_STORE_HYDRATED) {
      animateProgressTo(progressRef, MILESTONE_STORE_HYDRATED, 500);
    }
  }, [isColdStart, isHydrated]);

  // 6. Progress bar — slow crawl: inch toward ceiling while still waiting
  //    Asymptotic decay means it slows to near-zero before hitting the ceiling —
  //    the bar never freezes, but it also never falsely reaches 100%.
  useEffect(() => {
    if (!isColdStart || isReady) return;

    const tick = setInterval(() => {
      const current = progressRef.current;
      if (current >= MILESTONE_CEILING) return;
      const remaining = MILESTONE_CEILING - current;
      const step = remaining * 0.07; // 7% of remaining gap per 300ms tick
      progressRef.current = current + step;
      const bar = document.getElementById("shiftly-progress-bar");
      if (bar) bar.style.width = `${progressRef.current}%`;
    }, 300);

    return () => clearInterval(tick);
  }, [isColdStart, isReady]);

  // 7. Smooth transition out when application is ready
  useEffect(() => {
    if (typeof window === "undefined" || !isColdStart || dismissedRef.current) return;

    if (isReady) {
      const elapsed = Date.now() - mountTimeRef.current;
      const remainingDelay = Math.max(0, MIN_COLD_START_DURATION_MS - elapsed);

      const dismissTimer = setTimeout(() => {
        // Complete progress to 100% first — only happens when isReady is true
        animateProgressTo(progressRef, MILESTONE_COMPLETE, 350);

        // Give the 100% fill 400ms of visibility, then fade out
        setTimeout(() => {
          const loaderEl = document.getElementById("shiftly-initial-loader");
          if (loaderEl) {
            loaderEl.classList.add("loader-hidden");
            setTimeout(() => {
              loaderEl.style.display = "none";
              dismissedRef.current = true;
            }, 300);
          }
        }, 400);
      }, remainingDelay);

      return () => clearTimeout(dismissTimer);
    }
  }, [isColdStart, isReady]);

  return <>{children}</>;
}
