// Shiftly Push Manager — VAPID key handling, Web Push registration & DB synchronization

import { savePushSubscriptionAction, deletePushSubscriptionAction } from "@/app/actions/push-subscriptions";
import { SubscriptionRepository } from "./subscription-repository";

// Shiftly Public VAPID Key — must be set in NEXT_PUBLIC_VAPID_PUBLIC_KEY env var
const PUBLIC_VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;

function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export class PushManagerService {
  /** Subscribe browser to Web Push notifications & persist subscription in DB */
  public static async subscribeUser(existingRegistration?: ServiceWorkerRegistration): Promise<PushSubscription | null> {
    if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) {
      console.warn("[PushManager] Web Push is not supported in this browser.");
      return null;
    }

    try {
      const registration = existingRegistration || (await navigator.serviceWorker.getRegistration()) || (await navigator.serviceWorker.ready);
      if (!registration) {
        console.error("[PushManager] Service Worker registration not found.");
        return null;
      }

      let subscription = await registration.pushManager.getSubscription();

      if (!subscription) {
        const vapidKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY || PUBLIC_VAPID_KEY;
        if (!vapidKey) {
          const msg = "[PushManager] NEXT_PUBLIC_VAPID_PUBLIC_KEY is missing. " +
            "Add it to Vercel Dashboard → Settings → Environment Variables. " +
            "This is the root cause of push subscription failure in production.";
          console.error(msg);
          PushManagerService.lastError = "NEXT_PUBLIC_VAPID_PUBLIC_KEY not set in production environment";
          return null;
        }

        let applicationServerKey: Uint8Array | undefined;
        try {
          applicationServerKey = urlBase64ToUint8Array(vapidKey);
        } catch {
          console.error("[PushManager] VAPID key conversion failed — key may be malformed.");
          return null;
        }

        subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: applicationServerKey as unknown as BufferSource,
        });

        if (subscription) {
          console.log("PushSubscription created successfully.");
          console.log("Endpoint:", subscription.endpoint);
        }
      }

      if (subscription) {
        const p256dhKey = subscription.getKey("p256dh");
        const authKey = subscription.getKey("auth");

        const p256dh = p256dhKey ? btoa(String.fromCharCode(...new Uint8Array(p256dhKey))) : "";
        const auth = authKey ? btoa(String.fromCharCode(...new Uint8Array(authKey))) : "";

        const payload = {
          endpoint: subscription.endpoint,
          keys: { p256dh, auth },
        };

        // Cache locally
        SubscriptionRepository.setCachedSubscription({
          ...payload,
          subscribedAt: new Date().toISOString(),
        });

        // Persist to Neon DB asynchronously
        savePushSubscriptionAction(payload, navigator.userAgent).catch((err) => {
          console.warn("[PushManager] Failed to sync subscription to DB:", err);
        });
      }

      return subscription;
    } catch (err: unknown) {
      const error = err as DOMException | Error;
      console.error("[PushManager] Push subscription failed:", {
        name: error?.name || "UnknownError",
        message: error?.message || String(err),
        stack: error?.stack,
        file: "src/lib/pwa/push-manager.ts",
        line: 47,
      });
      PushManagerService.lastError = error?.message ? `${error.name}: ${error.message}` : String(err);
      return null;
    }
  }

  public static lastError: string | null = null;

  /** Unsubscribe from Web Push & remove from DB */
  public static async unsubscribeUser(): Promise<boolean> {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return false;

    try {
      const registration = await navigator.serviceWorker.ready;
      const subscription = await registration.pushManager.getSubscription();

      if (subscription) {
        const endpoint = subscription.endpoint;
        const success = await subscription.unsubscribe();

        if (success) {
          SubscriptionRepository.clearCachedSubscription();
          deletePushSubscriptionAction(endpoint).catch((err) => {
            console.warn("[PushManager] Failed to delete subscription from DB:", err);
          });
        }
        return success;
      }
      return true;
    } catch (err) {
      console.error("[PushManager] Unsubscribe error:", err);
      return false;
    }
  }

  /** Check current active push subscription */
  public static async getActiveSubscription(): Promise<PushSubscription | null> {
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return null;
    try {
      const registration = await navigator.serviceWorker.ready;
      return await registration.pushManager.getSubscription();
    } catch {
      return null;
    }
  }
}
