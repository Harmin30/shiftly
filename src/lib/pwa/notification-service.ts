// Shiftly Production Delivery Engine — Native Web Push & In-App Notification Delivery

import { NotificationEventBus, type ShiftlyNotificationEvent } from "./notification-event-bus";
import { PermissionManager } from "./permission-manager";
import { PushManagerService } from "./push-manager";
import { NotificationAnalytics } from "./notification-analytics";

export type NotificationCategory = "shift_reminder" | "upcoming_shift" | "shift_changed" | "schedule_updated" | "announcement";

export interface NotificationPreferences {
  upcomingShiftReminders: boolean;
  shiftChangeAlerts: boolean;
  announcements: boolean;
}

const PREFERENCES_STORAGE_KEY = "shiftly_notification_preferences";
const DELIVERED_IDS_STORAGE_KEY = "shiftly_delivered_notification_ids";
const MIGRATION_VERSION_KEY = "shiftly_notification_system_version";
const CURRENT_SYSTEM_VERSION = "2.0.0";

export class NotificationService {
  private static isSubscribedToEventBus = false;

  /** Initialize Notification Service listeners & one-time versioned migration */
  public static initialize(): void {
    if (typeof window === "undefined") return;

    // Run versioned one-time user migration on launch
    this.runOneTimeMigration();

    // Subscribe to Notification Event Bus once
    if (!this.isSubscribedToEventBus) {
      NotificationEventBus.subscribe((event) => this.handleNotificationEvent(event));
      this.isSubscribedToEventBus = true;
    }
  }

  /** One-time migration for existing users on version update */
  private static runOneTimeMigration(): void {
    if (typeof localStorage === "undefined") return;
    const recordedVersion = localStorage.getItem(MIGRATION_VERSION_KEY);

    if (recordedVersion !== CURRENT_SYSTEM_VERSION) {
      console.log(`[NotificationService] Migrating notification state to v${CURRENT_SYSTEM_VERSION}`);
      localStorage.setItem(MIGRATION_VERSION_KEY, CURRENT_SYSTEM_VERSION);

      // If browser permission is already granted, verify push subscription silently
      if (PermissionManager.getBrowserPermission() === "granted") {
        PushManagerService.subscribeUser().catch(console.warn);
      }
    }
  }

  /** Get user preference toggles */
  public static getPreferences(): NotificationPreferences {
    const defaultPrefs: NotificationPreferences = {
      upcomingShiftReminders: true,
      shiftChangeAlerts: true,
      announcements: true,
    };

    if (typeof localStorage === "undefined") return defaultPrefs;

    try {
      const raw = localStorage.getItem(PREFERENCES_STORAGE_KEY);
      return raw ? { ...defaultPrefs, ...JSON.parse(raw) } : defaultPrefs;
    } catch {
      return defaultPrefs;
    }
  }

  /** Update user preference toggles */
  public static updatePreferences(prefs: Partial<NotificationPreferences>): void {
    if (typeof localStorage === "undefined") return;
    try {
      const current = this.getPreferences();
      const updated = { ...current, ...prefs };
      localStorage.setItem(PREFERENCES_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn("[NotificationService] Failed to save preferences:", err);
    }
  }

  /** Handles events received from Notification Event Bus */
  private static async handleNotificationEvent(event: ShiftlyNotificationEvent): Promise<void> {
    // 1. Check deduplication ID
    if (this.isAlreadyDelivered(event.id)) {
      console.log(`[NotificationService] Suppressing duplicate notification ID: ${event.id}`);
      return;
    }

    // 2. Check user preference toggles
    const prefs = this.getPreferences();
    if (event.type === "shift_reminder" && !prefs.upcomingShiftReminders) return;
    if ((event.type === "shift_changed" || event.type === "schedule_updated") && !prefs.shiftChangeAlerts) return;
    if (event.type === "announcement" && !prefs.announcements) return;

    // 3. Record delivery attempt ID
    this.markDelivered(event.id);

    // 4. Duplicate Prevention: Check if App is Open (Foreground) vs Backgrounded
    const isAppVisible = typeof document !== "undefined" && document.visibilityState === "visible";

    if (isAppVisible) {
      // Show in-app notification / banner directly
      this.sendInApp(event);
    } else {
      // Send Native Push Notification via Service Worker
      await this.sendPush(event);
    }
  }

  /** Primary Delivery Mechanism A: Native Service Worker Push Notification */
  public static async sendPush(event: ShiftlyNotificationEvent): Promise<void> {
    if (!PermissionManager.isSupported() || PermissionManager.getBrowserPermission() !== "granted") {
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(event.title, {
        body: event.body,
        icon: "/icons/icon-192x192.png",
        badge: "/favicon-32x32.png",
        tag: event.tag || `shiftly-${event.type}`,
        data: {
          version: event.version,
          id: event.id,
          url: event.deepLink || "/home",
          type: event.type,
          shiftId: event.shiftId,
        },
      });
      NotificationAnalytics.trackEvent("notification_dispatched_push", { id: event.id, type: event.type });
    } catch (err) {
      console.warn("[NotificationService] Push notification dispatch failed, falling back to local:", err);
    }
  }

  /** Primary Delivery Mechanism B: In-App Notification Event */
  public static sendInApp(event: ShiftlyNotificationEvent): void {
    NotificationAnalytics.trackEvent("notification_dispatched_in_app", { id: event.id, type: event.type });
    // Triggers custom event in browser window for UI components to listen to
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("shiftly:in-app-notification", { detail: event }));
    }
  }

  /** Trigger manual test notification */
  public static async sendTestNotification(): Promise<void> {
    const testEvent: ShiftlyNotificationEvent = {
      version: 1,
      id: `test-notification-${Date.now()}`,
      type: "shift_reminder",
      title: "🔔 Shiftly Notification Test",
      body: "Native PWA notifications are active and ready for your hospital shifts!",
      deepLink: "/home",
      tag: "test-notification",
      timestamp: new Date().toISOString(),
    };

    if (PermissionManager.getBrowserPermission() === "granted") {
      await this.sendPush(testEvent);
    } else {
      this.sendInApp(testEvent);
    }
  }

  /** Deduplication helper check */
  private static isAlreadyDelivered(id: string): boolean {
    if (typeof localStorage === "undefined") return false;
    try {
      const raw = localStorage.getItem(DELIVERED_IDS_STORAGE_KEY);
      const delivered: string[] = raw ? JSON.parse(raw) : [];
      return delivered.includes(id);
    } catch {
      return false;
    }
  }

  /** Deduplication helper mark */
  private static markDelivered(id: string): void {
    if (typeof localStorage === "undefined") return;
    try {
      const raw = localStorage.getItem(DELIVERED_IDS_STORAGE_KEY);
      const delivered: string[] = raw ? JSON.parse(raw) : [];
      const updated = [id, ...delivered].slice(0, 50); // Keep last 50 IDs
      localStorage.setItem(DELIVERED_IDS_STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn("[NotificationService] Failed to mark delivered ID:", err);
    }
  }
}
