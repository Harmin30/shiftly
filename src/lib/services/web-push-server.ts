// Shiftly Web Push Server Module — VAPID signing & Web Push delivery to browser push services

import webpush from "web-push";
import { deletePushSubscriptionAction } from "@/app/actions/push-subscriptions";

const PUBLIC_VAPID_KEY = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
const PRIVATE_VAPID_KEY = process.env.VAPID_PRIVATE_KEY;
const VAPID_SUBJECT = process.env.VAPID_SUBJECT || "mailto:support@shiftly.app";

let isVapidConfigured = false;

function ensureVapidConfigured() {
  if (isVapidConfigured) return;

  if (!PUBLIC_VAPID_KEY || !PRIVATE_VAPID_KEY) {
    console.error("[WebPushServer] VAPID keys are not configured. Set NEXT_PUBLIC_VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY in your environment.");
    return;
  }

  try {
    webpush.setVapidDetails(
      VAPID_SUBJECT,
      PUBLIC_VAPID_KEY,
      PRIVATE_VAPID_KEY
    );
    isVapidConfigured = true;
  } catch (err) {
    console.error("[WebPushServer] VAPID configuration failed:", err);
  }
}

export interface ServerPushPayload {
  version: 1;
  id: string;
  type: string;
  shiftId?: string;
  title: string;
  body: string;
  deepLink: string;
  tag?: string;
  timestamp: string;
}

export interface SendPushResult {
  success: boolean;
  isExpired: boolean;
  statusCode?: number;
  error?: string;
}

/**
 * Sends a VAPID signed Web Push payload to a single subscription endpoint.
 * Automatically cleans up stale subscriptions on HTTP 404 or 410 response.
 */
export async function sendServerWebPush(
  subscription: {
    endpoint: string;
    p256dh: string;
    auth: string;
  },
  payload: ServerPushPayload
): Promise<SendPushResult> {
  ensureVapidConfigured();

  const pushSubscription = {
    endpoint: subscription.endpoint,
    keys: {
      p256dh: subscription.p256dh,
      auth: subscription.auth,
    },
  };

  const options: webpush.RequestOptions = {
    TTL: 3600, // 1 hour TTL: Shift reminders expire if missed for > 1hr
    urgency: "high", // High priority delivery for native OS tray alerts
  };

  try {
    await webpush.sendNotification(
      pushSubscription,
      JSON.stringify(payload),
      options
    );
    return { success: true, isExpired: false, statusCode: 201 };
  } catch (err: unknown) {
    const error = err as { statusCode?: number; message?: string };
    const statusCode = error.statusCode;

    // HTTP 404 (Not Found) or 410 (Gone): Endpoint is expired or unsubscribed
    if (statusCode === 404 || statusCode === 410) {
      console.log(`[WebPushServer] Subscription expired/stale (${statusCode}): ${subscription.endpoint}. Cleaning up...`);
      deletePushSubscriptionAction(subscription.endpoint).catch(console.warn);
      return { success: false, isExpired: true, statusCode, error: "Subscription expired/stale" };
    }

    console.warn(`[WebPushServer] Web Push delivery failed (${statusCode}):`, error.message || error);
    return {
      success: false,
      isExpired: false,
      statusCode,
      error: error.message || "Push delivery failed",
    };
  }
}
