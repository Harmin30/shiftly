// Shiftly PWA Telemetry & Analytics Stubs

export type PWAEvent =
  | "installed"
  | "offline_launch"
  | "cache_hit"
  | "sync_failure"
  | "update_installed"
  | "prompt_dismissed";

export function trackPWAEvent(event: PWAEvent, metadata?: Record<string, unknown>): void {
  if (typeof window === "undefined") return;

  const payload = {
    event,
    timestamp: new Date().toISOString(),
    displayMode: window.matchMedia("(display-mode: standalone)").matches ? "standalone" : "browser",
    ...metadata,
  };

  console.log(`[PWA Telemetry] Event logged: ${event}`, payload);
}
