// Shiftly Global Notification & Service Worker State Store

import { PermissionManager } from "./permission-manager";
import { PushManagerService } from "./push-manager";
import { registerServiceWorker } from "./register-sw";
import { NotificationService } from "./notification-service";
import { useEffect, useState } from "react";

export interface NotificationStoreState {
  permission: NotificationPermission;
  isSupported: boolean;
  isSwReady: boolean;
  subscription: PushSubscription | null;
  isRequesting: boolean;
  isTesting: boolean;
  isInitialized: boolean;
}

type Listener = (state: NotificationStoreState) => void;

class NotificationStoreManager {
  private listeners: Set<Listener> = new Set();
  private hasInitialized = false;

  private state: NotificationStoreState = {
    // Always start with safe defaults — real values are set in initialize() (client-only)
    permission: "default",
    isSupported: false,
    isSwReady: false,
    subscription: null,
    isRequesting: false,
    isTesting: false,
    isInitialized: false,
  };

  public getState(): NotificationStoreState {
    return this.state;
  }

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    // Call immediately with current state
    listener(this.state);
    return () => {
      this.listeners.delete(listener);
    };
  }

  private setState(partial: Partial<NotificationStoreState>): void {
    this.state = { ...this.state, ...partial };
    this.listeners.forEach((listener) => listener(this.state));
  }

  public async initialize(): Promise<void> {
    if (typeof window === "undefined") return;
    if (this.hasInitialized) return;
    this.hasInitialized = true;

    // 1. Initial Permission & Support Check
    const isSupported = PermissionManager.isSupported();
    const permission = isSupported ? PermissionManager.getBrowserPermission() : "default";

    this.setState({ isSupported, permission });

    // 2. Register Service Worker with ready-state check (No load event race condition)
    if (isSupported) {
      try {
        const reg = await registerServiceWorker();
        if (reg) {
          this.setState({ isSwReady: true });
        }
      } catch (err) {
        console.warn("[NotificationStore] SW registration error:", err);
      }

      // Check for active push subscription if permission granted
      if (permission === "granted") {
        try {
          let sub = await PushManagerService.getActiveSubscription();
          if (!sub) {
            console.log("[NotificationStore] Permission granted but no active subscription. Attempting automatic subscription...");
            sub = await PushManagerService.subscribeUser();
          }
          this.setState({ subscription: sub });
        } catch (err) {
          console.warn("[NotificationStore] Automatic push subscription initialization failed:", err);
          this.setState({ subscription: null });
        }
      }

      // 3. Set up native Permission Query listener for instant OS/Browser setting sync
      if ("permissions" in navigator && navigator.permissions.query) {
        try {
          const status = await navigator.permissions.query({ name: "notifications" as PermissionName });
          status.onchange = () => {
            console.log("[NotificationStore] Permission change detected:", status.state);
            const newPerm = status.state as NotificationPermission;
            this.setState({ permission: newPerm });
            if (newPerm === "granted") {
              PushManagerService.subscribeUser().then((sub) => {
                this.setState({ subscription: sub });
              }).catch(console.warn);
            }
          };
        } catch {
          // navigator.permissions.query may throw in some browser security contexts
        }
      }
    }

    // Initialize notification service listeners
    NotificationService.initialize();

    // Mark store as fully initialized
    this.setState({ isInitialized: true });
  }

  public async requestPermission(): Promise<NotificationPermission> {
    if (typeof window === "undefined" || !PermissionManager.isSupported()) {
      return "denied";
    }

    this.setState({ isRequesting: true });
    PermissionManager.resetSuppression();

    try {
      const result = await Notification.requestPermission();
      this.setState({ permission: result });

      if (result === "granted") {
        const sub = await PushManagerService.subscribeUser();
        this.setState({ subscription: sub });
      }

      return result;
    } catch (err) {
      console.warn("[NotificationStore] Permission request error:", err);
      return this.state.permission;
    } finally {
      this.setState({ isRequesting: false });
    }
  }

  public async subscribeDevice(existingRegistration?: ServiceWorkerRegistration): Promise<{ subscription: PushSubscription | null; error?: string }> {
    if (typeof window === "undefined" || !PermissionManager.isSupported()) {
      return { subscription: null, error: "Web Push not supported in this browser" };
    }

    this.setState({ isRequesting: true });
    try {
      const sub = await PushManagerService.subscribeUser(existingRegistration);
      this.setState({ subscription: sub });
      const error = sub ? undefined : (PushManagerService.lastError || "Subscription creation failed");
      return { subscription: sub, error };
    } catch (err) {
      console.warn("[NotificationStore] Push subscription retry failed:", err);
      const errorMessage = err instanceof Error ? `${err.name}: ${err.message}` : String(err);
      return { subscription: null, error: errorMessage };
    } finally {
      this.setState({ isRequesting: false });
    }
  }

  public async sendTestNotification(): Promise<void> {
    this.setState({ isTesting: true });
    try {
      await NotificationService.sendTestNotification();
    } finally {
      this.setState({ isTesting: false });
    }
  }
}

export const NotificationStore = new NotificationStoreManager();

export function useNotificationStore(): NotificationStoreState & {
  requestPermission: () => Promise<NotificationPermission>;
  subscribeDevice: (existingRegistration?: ServiceWorkerRegistration) => Promise<{ subscription: PushSubscription | null; error?: string }>;
  sendTestNotification: () => Promise<void>;
} {
  const [state, setState] = useState<NotificationStoreState>(() => NotificationStore.getState());

  useEffect(() => {
    return NotificationStore.subscribe((newState) => {
      setState(newState);
    });
  }, []);

  return {
    ...state,
    requestPermission: () => NotificationStore.requestPermission(),
    subscribeDevice: (reg?: ServiceWorkerRegistration) => NotificationStore.subscribeDevice(reg),
    sendTestNotification: () => NotificationStore.sendTestNotification(),
  };
}
