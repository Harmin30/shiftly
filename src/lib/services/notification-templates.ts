// Shiftly Centralized Notification Template Builder
// Unified factory for push notification titles, copy formatting, and payload creation.

export type NotificationType = "shift_reminder" | "department_alert" | "announcement" | "test_notification";

export interface TemplateOptions {
  type: NotificationType;
  shiftId?: string;
  department?: string;
  doctorName?: string;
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

    // Format dynamic doctor display name with robust case-insensitive prefix parsing
    let doctorDisplayName = options.doctorName ? options.doctorName.trim() : "";
    if (doctorDisplayName) {
      const lower = doctorDisplayName.toLowerCase();
      if (lower.startsWith("dr. ")) {
        doctorDisplayName = `Dr. ${doctorDisplayName.slice(4).trim()}`;
      } else if (lower.startsWith("dr.")) {
        doctorDisplayName = `Dr. ${doctorDisplayName.slice(3).trim()}`;
      } else if (lower.startsWith("dr ")) {
        doctorDisplayName = `Dr. ${doctorDisplayName.slice(3).trim()}`;
      } else {
        doctorDisplayName = `Dr. ${doctorDisplayName}`;
      }
    }

    // Format dynamic department text
    const rawDept = options.department ? options.department.trim() : "";
    const deptText = rawDept
      ? (rawDept.toLowerCase().endsWith("department") ? rawDept : `${rawDept} department`)
      : "your department";

    let title = options.customTitle || "Shiftly Update";
    let body = options.customBody || "You have a new shift update.";
    let tag = `shiftly-${options.type}`;

    switch (options.type) {
      case "shift_reminder": {
        title = options.customTitle || (
          doctorDisplayName
            ? `🩺 ${doctorDisplayName} — Quick Check-in`
            : "🩺 Quick Shift Check-in"
        );
        body = options.customBody || `Are you still working in the ${deptText}?\n\nDon't forget to update your shift.`;
        tag = options.shiftId ? `shift-reminder-${options.shiftId}` : "shift-reminder";
        break;
      }
      case "department_alert": {
        title = options.customTitle || "🚨 Department Transfer Alert";
        body = options.customBody || `Your shift location updated to ${deptText}.`;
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
        title = options.customTitle || "🔔 Shiftly Test Notification";
        body = options.customBody || "Push notifications are active and working on this device.";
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
