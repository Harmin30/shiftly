// Shiftly Permission Manager — Handles notification prompt eligibility & suppression rules

const DISMISSED_UNTIL_KEY = "shiftly_notification_prompt_dismissed_until";
const NEVER_PROMPT_KEY = "shiftly_notification_prompt_never";

export class PermissionManager {
  /** Check if browser supports Web Notifications */
  public static isSupported(): boolean {
    return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;
  }

  /** Get raw browser notification permission state */
  public static getBrowserPermission(): NotificationPermission {
    if (!this.isSupported()) return "denied";
    return Notification.permission;
  }

  /** Determines if the Shiftly permission sheet should automatically be shown to the user */
  public static shouldShowPermissionSheet(): boolean {
    if (!this.isSupported()) return false;

    const currentPermission = this.getBrowserPermission();
    if (currentPermission !== "default") return false;

    if (typeof localStorage === "undefined") return false;

    // Check if user selected "Don't ask again"
    const neverPrompt = localStorage.getItem(NEVER_PROMPT_KEY);
    if (neverPrompt === "true") return false;

    // Check 7-day "Maybe Later" suppression timer
    const dismissedUntil = localStorage.getItem(DISMISSED_UNTIL_KEY);
    if (dismissedUntil) {
      const untilMs = parseInt(dismissedUntil, 10);
      if (!isNaN(untilMs) && Date.now() < untilMs) {
        return false; // Still within 7-day suppression period
      }
    }

    return true;
  }

  /** Called when user selects "Maybe Later" — suppresses prompt for 7 days */
  public static recordMaybeLater(): void {
    if (typeof localStorage === "undefined") return;
    const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
    const expireTime = Date.now() + sevenDaysMs;
    localStorage.setItem(DISMISSED_UNTIL_KEY, expireTime.toString());
  }

  /** Called when user chooses to dismiss permanently */
  public static recordDontAskAgain(): void {
    if (typeof localStorage === "undefined") return;
    localStorage.setItem(NEVER_PROMPT_KEY, "true");
  }

  /** Clears prompt suppression state (used when user manually opens settings) */
  public static resetSuppression(): void {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(DISMISSED_UNTIL_KEY);
    localStorage.removeItem(NEVER_PROMPT_KEY);
  }
}
