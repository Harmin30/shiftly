// Shiftly Subscription Repository — Manages local subscription cache and server sync status

const SUBSCRIPTION_CACHE_KEY = "shiftly_push_subscription_cached";

export interface CachedPushSubscription {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
  subscribedAt: string;
}

export class SubscriptionRepository {
  public static getCachedSubscription(): CachedPushSubscription | null {
    if (typeof localStorage === "undefined") return null;
    try {
      const data = localStorage.getItem(SUBSCRIPTION_CACHE_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  public static setCachedSubscription(subscription: CachedPushSubscription): void {
    if (typeof localStorage === "undefined") return;
    try {
      localStorage.setItem(SUBSCRIPTION_CACHE_KEY, JSON.stringify(subscription));
    } catch (err) {
      console.warn("[SubscriptionRepository] Failed to save subscription to cache:", err);
    }
  }

  public static clearCachedSubscription(): void {
    if (typeof localStorage === "undefined") return;
    localStorage.removeItem(SUBSCRIPTION_CACHE_KEY);
  }
}
