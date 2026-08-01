"use server";

import { db } from "@/lib/db/client";
import { pushSubscriptions } from "@/lib/db/schema/push-subscriptions";
import { eq } from "drizzle-orm";
import { getOrCreateAuthUser } from "@/lib/services/user-service";

export interface PushSubscriptionPayload {
  endpoint: string;
  keys: {
    p256dh: string;
    auth: string;
  };
}

/**
 * Persists a Web Push subscription into Neon PostgreSQL.
 * Source of truth for push notifications.
 */
export async function savePushSubscriptionAction(
  subscription: PushSubscriptionPayload,
  userAgent?: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!subscription || !subscription.endpoint || !subscription.keys) {
      return { success: false, error: "Invalid subscription payload" };
    }

    const user = await getOrCreateAuthUser();
    const userId = user?.id || null;

    // Check if subscription already exists
    const existing = await db
      .select()
      .from(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, subscription.endpoint))
      .limit(1);

    if (existing.length > 0) {
      await db
        .update(pushSubscriptions)
        .set({
          userId: userId || existing[0].userId,
          p256dh: subscription.keys.p256dh,
          auth: subscription.keys.auth,
          userAgent: userAgent || existing[0].userAgent,
          updatedAt: new Date(),
        })
        .where(eq(pushSubscriptions.endpoint, subscription.endpoint));
    } else {
      await db.insert(pushSubscriptions).values({
        userId,
        endpoint: subscription.endpoint,
        p256dh: subscription.keys.p256dh,
        auth: subscription.keys.auth,
        userAgent: userAgent || null,
      });
    }

    return { success: true };
  } catch (err) {
    console.error("Failed to save push subscription to Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

/**
 * Removes a Web Push subscription from Neon PostgreSQL on logout/opt-out.
 */
export async function deletePushSubscriptionAction(
  endpoint: string
): Promise<{ success: boolean; error?: string }> {
  try {
    if (!endpoint) return { success: true };

    await db
      .delete(pushSubscriptions)
      .where(eq(pushSubscriptions.endpoint, endpoint));

    return { success: true };
  } catch (err) {
    console.error("Failed to delete push subscription from Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
