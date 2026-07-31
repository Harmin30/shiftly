// Shiftly Web Notification Infrastructure Client Service

export type NotificationCategory = "shift_reminder" | "upcoming_shift" | "leave_approval" | "announcement";

export interface NotificationPayload {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  category?: NotificationCategory;
  url?: string;
}

export class NotificationService {
  public static isSupported(): boolean {
    return typeof window !== "undefined" && "Notification" in window && "serviceWorker" in navigator;
  }

  public static async requestPermission(): Promise<NotificationPermission> {
    if (!this.isSupported()) return "denied";
    return Notification.requestPermission();
  }

  public static getPermission(): NotificationPermission {
    if (!this.isSupported()) return "denied";
    return Notification.permission;
  }

  public static async subscribe(): Promise<PushSubscription | null> {
    if (!this.isSupported()) return null;

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        // Soft subscription placeholder (VAPID key to be injected by backend later)
        console.log("[NotificationService] Ready for VAPID Push Subscription.");
      }

      return subscription;
    } catch (err) {
      console.warn("[NotificationService] Error subscribing to push notifications:", err);
      return null;
    }
  }

  public static async unsubscribe(): Promise<boolean> {
    if (!this.isSupported()) return false;

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();
      if (subscription) {
        return await subscription.unsubscribe();
      }
      return true;
    } catch (err) {
      console.warn("[NotificationService] Error unsubscribing:", err);
      return false;
    }
  }

  public static async showLocalNotification(payload: NotificationPayload): Promise<void> {
    if (!this.isSupported() || this.getPermission() !== "granted") return;

    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(payload.title, {
        body: payload.body,
        icon: payload.icon || "/icons/icon-192x192.png",
        badge: payload.badge || "/favicon-32x32.png",
        data: { url: payload.url || "/home", category: payload.category },
      });
    } catch (err) {
      console.warn("[NotificationService] Local notification error:", err);
    }
  }
}
