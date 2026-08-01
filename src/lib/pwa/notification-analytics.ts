// Shiftly Notification Analytics — Metric tracking for notification engagements

export type NotificationMetricType =
  | "permission_prompt_shown"
  | "permission_granted"
  | "permission_denied"
  | "permission_maybe_later"
  | "notification_dispatched_in_app"
  | "notification_dispatched_push"
  | "notification_clicked"
  | "notification_dismissed";

export interface NotificationMetric {
  type: NotificationMetricType;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

const METRICS_STORAGE_KEY = "shiftly_notification_analytics_events";

export class NotificationAnalytics {
  public static trackEvent(type: NotificationMetricType, metadata?: Record<string, unknown>): void {
    if (typeof localStorage === "undefined") return;

    try {
      const metric: NotificationMetric = {
        type,
        timestamp: new Date().toISOString(),
        metadata,
      };

      const existingRaw = localStorage.getItem(METRICS_STORAGE_KEY);
      const existing: NotificationMetric[] = existingRaw ? JSON.parse(existingRaw) : [];
      
      // Keep last 100 events
      const updated = [metric, ...existing].slice(0, 100);
      localStorage.setItem(METRICS_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn("[NotificationAnalytics] Failed to track metric:", err);
    }
  }

  public static getMetrics(): NotificationMetric[] {
    if (typeof localStorage === "undefined") return [];
    try {
      const raw = localStorage.getItem(METRICS_STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  }
}
