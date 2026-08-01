// Shiftly Notification Event Bus — Decouples reminder generation from delivery
export type NotificationEventType = "shift_reminder" | "shift_changed" | "schedule_updated" | "announcement";

export interface ShiftlyNotificationEvent {
  version: 1;
  id: string;
  type: NotificationEventType;
  shiftId?: string;
  userId?: string;
  title: string;
  body: string;
  deepLink: string;
  tag?: string;
  timestamp: string;
  metadata?: Record<string, unknown>;
}

type NotificationEventListener = (event: ShiftlyNotificationEvent) => void;

class EventBus {
  private listeners: Set<NotificationEventListener> = new Set();

  public subscribe(listener: NotificationEventListener): () => void {
    this.listeners.add(listener);
    return () => {
      this.listeners.delete(listener);
    };
  }

  public emit(event: ShiftlyNotificationEvent): void {
    this.listeners.forEach((listener) => {
      try {
        listener(event);
      } catch (err) {
        console.error("[NotificationEventBus] Error processing listener:", err);
      }
    });
  }
}

export const NotificationEventBus = new EventBus();
