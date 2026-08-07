/**
 * Shiftly Startup Performance Logger
 * Measures and logs key cold start milestones in sequence.
 */

class StartupLoggerImpl {
  private startTime: number = 0;
  private loggedMilestones: Set<string> = new Set();

  constructor() {
    if (typeof window !== "undefined" && window.performance) {
      const navEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      this.startTime = navEntry ? navEntry.startTime : 0;
    }

    if (typeof window !== "undefined") {
      this.initPerformanceObservers();
      // Log app launch immediately upon module execution
      this.logMilestone("🚀 App icon tapped     ", 0);

      // Log HTML received timing
      if (document.readyState === "complete" || document.readyState === "interactive") {
        this.markHtmlReceived();
      } else {
        window.addEventListener("DOMContentLoaded", () => this.markHtmlReceived(), { once: true });
      }
    }
  }

  private initPerformanceObservers(): void {
    if (typeof window === "undefined" || !("PerformanceObserver" in window)) return;

    try {
      const paintObserver = new PerformanceObserver((entryList) => {
        for (const entry of entryList.getEntries()) {
          if (entry.name === "first-contentful-paint") {
            this.logMilestone("🎨 First Contentful Paint", Math.round(entry.startTime));
          }
        }
      });
      paintObserver.observe({ type: "paint", buffered: true });
    } catch {
      // ignore if paint observer unsupported
    }
  }

  private getTimeElapsed(): number {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    return Math.round(now - this.startTime);
  }

  private logMilestone(label: string, customMs?: number): void {
    if (typeof window === "undefined") return;
    if (this.loggedMilestones.has(label)) return;

    this.loggedMilestones.add(label);
    const ms = customMs !== undefined ? customMs : this.getTimeElapsed();
    console.log(`${label} ${ms.toString().padStart(4, " ")} ms`);
  }

  public markHtmlReceived(): void {
    if (typeof window !== "undefined" && window.performance) {
      const navEntry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming;
      const htmlMs = navEntry ? Math.round(navEntry.responseEnd) : this.getTimeElapsed();
      this.logMilestone("📄 HTML received       ", htmlMs);
    }
  }

  public markReactMounted(): void {
    this.logMilestone("⚛️ React mounted       ");
  }

  public markProvidersReady(): void {
    this.logMilestone("📦 Providers ready     ");
  }

  public markLocalDataRestored(): void {
    this.logMilestone("🗂 Local data restored ");
  }

  public markHomeRendered(): void {
    this.logMilestone("🏠 Home rendered       ");
  }

  public markBackgroundSyncStarted(): void {
    this.logMilestone("☁️ Background sync started");
  }

  public markAuthRestored(): void {
    this.logMilestone("🔐 Auth restored      ");
  }

  public markInteractive(): void {
    this.logMilestone("✅ Interactive        ");
  }

  public reset(): void {
    this.loggedMilestones.clear();
    this.startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
  }
}

export const StartupLogger = new StartupLoggerImpl();
