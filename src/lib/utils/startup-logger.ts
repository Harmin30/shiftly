/**
 * Shiftly Startup Performance Logger
 * Measures and logs key milestones during cold start in development mode.
 */

class StartupLoggerImpl {
  private startTime: number;
  private loggedMilestones: Set<string> = new Set();
  private isDev: boolean;

  constructor() {
    this.startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
    this.isDev = process.env.NODE_ENV === "development";

    if (this.isDev && typeof window !== "undefined") {
      // Log app launch immediately upon module execution
      this.logMilestone("🚀 App launch          ", 0);
    }
  }

  private getTimeElapsed(): number {
    const now = typeof performance !== "undefined" ? performance.now() : Date.now();
    return Math.round(now - this.startTime);
  }

  private logMilestone(label: string, customMs?: number): void {
    if (!this.isDev || typeof window === "undefined") return;
    if (this.loggedMilestones.has(label)) return;

    this.loggedMilestones.add(label);
    const ms = customMs !== undefined ? customMs : this.getTimeElapsed();
    console.log(`${label} ${ms.toString().padStart(4, " ")} ms`);
  }

  public markProvidersReady(): void {
    this.logMilestone("📦 Providers ready    ");
  }

  public markAuthRestored(): void {
    this.logMilestone("🔐 Auth restored     ");
  }

  public markProfileLoaded(): void {
    this.logMilestone("🗂️ Profile loaded    ");
  }

  public markShiftsLoaded(): void {
    this.logMilestone("📅 Shifts loaded     ");
  }

  public markFirstUiRendered(): void {
    this.logMilestone("🎨 First UI rendered ");
  }

  public markInteractive(): void {
    this.logMilestone("✅ Interactive       ");
  }

  public reset(): void {
    this.loggedMilestones.clear();
    this.startTime = typeof performance !== "undefined" ? performance.now() : Date.now();
  }
}

export const StartupLogger = new StartupLoggerImpl();
