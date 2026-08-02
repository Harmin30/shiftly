// Shiftly Centralized Notification Template Builder
// Unified factory for push notification titles, copy formatting, and payload creation.

export type NotificationType = "shift_reminder" | "department_alert" | "announcement" | "test_notification";

export interface TemplateOptions {
  type: NotificationType;
  shiftId?: string;
  department?: string;
  reminderScheduledTime?: string;
  customTitle?: string;
  customBody?: string;
  deepLink?: string;
}

export interface FormattedNotificationPayload {
  id: string;
  type: NotificationType;
  shiftId?: string;
  title: string;
  body: string;
  deepLink: string;
  tag: string;
  timestamp: string;
  icon: string;
  badge: string;
}

export class NotificationTemplateFactory {
  /**
   * Generates a standardized, clean, mobile-friendly notification payload.
   */
  public static createPayload(options: TemplateOptions): FormattedNotificationPayload {
    const timestamp = new Date().toISOString();
    const deepLink = options.deepLink || "/home";
    const departmentName = options.department ? options.department.trim() : "your department";

    let title = options.customTitle || "Shiftly Update";
    let body = options.customBody || "You have a new shift update.";
    let tag = `shiftly-${options.type}`;

    switch (options.type) {
      case "shift_reminder": {
        title = "🔔 Mid-Shift Check-in";
        body = `Still working in ${departmentName}?\nDon't forget to update your shift.`;
        tag = options.shiftId ? `shift-reminder-${options.shiftId}` : "shift-reminder";
        break;
      }
      case "department_alert": {
        title = "🚨 Department Transfer Alert";
        body = `Your shift location updated to ${departmentName}.`;
        tag = options.shiftId ? `department-alert-${options.shiftId}` : "department-alert";
        break;
      }
      case "announcement": {
        title = options.customTitle || "📢 Hospital Announcement";
        body = options.customBody || "Check Shiftly for the latest updates.";
        tag = "hospital-announcement";
        break;
      }
      case "test_notification": {
        title = "🔔 Shiftly Test Notification";
        body = "Push notifications are active and working on this device.";
        tag = "test-notification";
        break;
      }
    }

    const id = options.shiftId && options.reminderScheduledTime
      ? `shift-reminder-${options.shiftId}-${options.reminderScheduledTime}`
      : `notification-${Date.now()}-${Math.random().toString(36).substring(2, 7)}`;

    return {
      id,
      type: options.type,
      shiftId: options.shiftId,
      title,
      body,
      deepLink,
      tag,
      timestamp,
      icon: "/icons/icon-192x192.png",
      badge: "/favicon-32x32.png",
    };
  }
}
