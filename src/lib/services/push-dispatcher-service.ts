// Shiftly Production Push Dispatcher — Provider-agnostic background batch execution engine

import { db } from "@/lib/db/client";
import { shifts } from "@/lib/db/schema/shifts";
import { users } from "@/lib/db/schema/users";
import { pushSubscriptions } from "@/lib/db/schema/push-subscriptions";
import { pushDeliveryLogs, pushExecutionRuns, pushExecutionLocks } from "@/lib/db/schema/push-deliveries";
import { sendServerWebPush, type ServerPushPayload } from "./web-push-server";
import { NotificationTemplateFactory } from "./notification-templates";
import { eq, and, sql, inArray } from "drizzle-orm";

export interface DispatcherMetrics {
  executionTimeMs: number;
  remindersFound: number;
  notificationsSent: number;
  skipped: number;
  expiredSubscriptionsRemoved: number;
  failures: number;
}

const LOCK_KEY = "shiftly_push_dispatcher_lock";
const LOCK_TTL_SECONDS = 30;
const EXECUTION_TIMEOUT_MS = 25000; // 25s timeout guard for serverless environments

export class PushDispatcherService {
  /**
   * Main entry point for background notification dispatching.
   * Fully decoupled from client framework and cloud provider schedulers.
   */
  public static async dispatch(): Promise<{ success: boolean; metrics: DispatcherMetrics; error?: string }> {
    const startTime = Date.now();
    const startedAt = new Date();

    let remindersFoundCount = 0;
    let sentCount = 0;
    let skippedCount = 0;
    let expiredCount = 0;
    let failureCount = 0;

    // 1. Acquire Distributed Execution Lock to prevent cron overlap
    const lockAcquired = await this.acquireExecutionLock();
    if (!lockAcquired) {
      console.log("[PushDispatcher] Concurrent execution detected. Skipping this run.");
      return {
        success: true,
        metrics: {
          executionTimeMs: Date.now() - startTime,
          remindersFound: 0,
          notificationsSent: 0,
          skipped: 0,
          expiredSubscriptionsRemoved: 0,
          failures: 0,
        },
      };
    }

    try {
      // Setup 25-second execution timeout guard
      const timeoutPromise = new Promise<never>((_, reject) => {
        setTimeout(() => reject(new Error("Execution timeout limit reached (25s)")), EXECUTION_TIMEOUT_MS);
      });

      const dispatchPromise = (async () => {
        // 2. Query Neon Database using current timestamp (NOW()) for due shifts (never delivered early)
        const nowMs = Date.now();
        const nowIso = new Date(nowMs).toISOString();

        const dueShifts = await db
          .select()
          .from(shifts)
          .where(
            and(
              eq(shifts.status, "active"),
              sql`reminder_scheduled_time IS NOT NULL AND reminder_scheduled_time <= ${nowIso}`
            )
          );

        remindersFoundCount = dueShifts.length;

        if (dueShifts.length === 0) {
          return;
        }

        // 3. Batch load active subscriptions & user display names for shift owners
        const userIds = Array.from(new Set(dueShifts.map((s) => s.userId).filter(Boolean))) as string[];

        const [activeSubscriptions, userRecords] = await Promise.all([
          userIds.length > 0
            ? db.select().from(pushSubscriptions).where(inArray(pushSubscriptions.userId, userIds))
            : db.select().from(pushSubscriptions),
          userIds.length > 0
            ? db.select().from(users).where(inArray(users.id, userIds))
            : [],
        ]);

        if (activeSubscriptions.length === 0) {
          console.log("[PushDispatcher] No active device subscriptions found for due shifts.");
          return;
        }

        const userMap = new Map(userRecords.map((u) => [u.id, u.name]));

        // 4. Batch load existing delivery logs to verify idempotency
        const notificationIds = dueShifts.map(
          (s) => `shift-reminder-${s.id}-${s.reminderScheduledTime}`
        );

        const existingLogs = await db
          .select()
          .from(pushDeliveryLogs)
          .where(inArray(pushDeliveryLogs.notificationId, notificationIds));

        const deliveredMap = new Set(
          existingLogs
            .filter((log) => log.status === "delivered")
            .map((log) => `${log.notificationId}:${log.endpoint}`)
        );

        // Track in-flight deliveries in current execution batch to prevent duplicate sends if cron runs concurrently
        const inFlightSet = new Set<string>();

        // 5. Process in-memory delivery pipeline across device endpoints
        for (const shift of dueShifts) {
          const notificationId = `shift-reminder-${shift.id}-${shift.reminderScheduledTime}`;
          
          // Filter subscriptions relevant for this shift owner
          const targetSubs = activeSubscriptions.filter(
            (sub) => !shift.userId || sub.userId === shift.userId
          );

          const scheduledMs = shift.reminderScheduledTime ? new Date(shift.reminderScheduledTime).getTime() : nowMs;
          const deliveryDelayMs = Math.max(0, nowMs - scheduledMs);

          const doctorName = shift.userId ? userMap.get(shift.userId) : undefined;

          for (const sub of targetSubs) {
            const idempotencyKey = `${notificationId}:${sub.endpoint}`;

            // Check if this endpoint already received this notification ID or is in-flight
            if (deliveredMap.has(idempotencyKey) || inFlightSet.has(idempotencyKey)) {
              skippedCount++;
              continue;
            }

            inFlightSet.add(idempotencyKey);

            // Generate clean notification payload using NotificationTemplateFactory
            const formattedPayload = NotificationTemplateFactory.createPayload({
              type: "shift_reminder",
              shiftId: shift.id,
              department: shift.department,
              doctorName,
              reminderScheduledTime: shift.reminderScheduledTime || undefined,
            });

            const payload: ServerPushPayload = {
              version: 1,
              id: formattedPayload.id,
              type: formattedPayload.type,
              shiftId: formattedPayload.shiftId,
              title: formattedPayload.title,
              body: formattedPayload.body,
              deepLink: formattedPayload.deepLink,
              tag: formattedPayload.tag,
              timestamp: formattedPayload.timestamp,
            };

            const result = await sendServerWebPush(
              { endpoint: sub.endpoint, p256dh: sub.p256dh, auth: sub.auth },
              payload
            );

            if (result.success) {
              sentCount++;
              console.log(
                `[PushDispatcher] Push delivered: type=shift_reminder, id="${notificationId}", dept="${shift.department}", scheduled="${shift.reminderScheduledTime}", delayMs=${deliveryDelayMs}ms`
              );
              await db.insert(pushDeliveryLogs).values({
                notificationId,
                shiftId: shift.id,
                userId: sub.userId,
                endpoint: sub.endpoint,
                type: "shift_reminder",
                status: "delivered",
                deliveredAt: new Date(),
              });
            } else if (result.isExpired) {
              expiredCount++;
              await db.insert(pushDeliveryLogs).values({
                notificationId,
                shiftId: shift.id,
                userId: sub.userId,
                endpoint: sub.endpoint,
                type: "shift_reminder",
                status: "expired",
                errorMessage: result.error || "Endpoint expired",
              });
            } else {
              failureCount++;
              await db.insert(pushDeliveryLogs).values({
                notificationId,
                shiftId: shift.id,
                userId: sub.userId,
                endpoint: sub.endpoint,
                type: "shift_reminder",
                status: "failed",
                errorMessage: result.error || "Web push error",
              });
            }
          }
        }
      })();

      await Promise.race([dispatchPromise, timeoutPromise]);
    } catch (err) {
      console.error("[PushDispatcher] Run error:", err);
      return {
        success: false,
        metrics: {
          executionTimeMs: Date.now() - startTime,
          remindersFound: remindersFoundCount,
          notificationsSent: sentCount,
          skipped: skippedCount,
          expiredSubscriptionsRemoved: expiredCount,
          failures: failureCount + 1,
        },
        error: err instanceof Error ? err.message : "Unknown error",
      };
    } finally {
      // 6. Record execution run metrics & release lock
      const durationMs = Date.now() - startTime;
      await db.insert(pushExecutionRuns).values({
        startedAt,
        finishedAt: new Date(),
        dueCount: remindersFoundCount,
        deliveredCount: sentCount,
        skippedCount,
        expiredCount,
        failedCount: failureCount,
        durationMs,
      }).catch(console.warn);

      await this.releaseExecutionLock();
    }

    return {
      success: true,
      metrics: {
        executionTimeMs: Date.now() - startTime,
        remindersFound: remindersFoundCount,
        notificationsSent: sentCount,
        skipped: skippedCount,
        expiredSubscriptionsRemoved: expiredCount,
        failures: failureCount,
      },
    };
  }

  /** Acquire distributed execution lock */
  private static async acquireExecutionLock(): Promise<boolean> {
    try {
      const now = new Date();
      const expiresAt = new Date(now.getTime() + LOCK_TTL_SECONDS * 1000);

      const existingLock = await db
        .select()
        .from(pushExecutionLocks)
        .where(eq(pushExecutionLocks.lockKey, LOCK_KEY))
        .limit(1);

      if (existingLock.length > 0) {
        if (existingLock[0].expiresAt > now) {
          return false; // Valid lock held by another process
        }
        // Lock expired -> overwrite
        await db
          .update(pushExecutionLocks)
          .set({ lockedAt: now, expiresAt })
          .where(eq(pushExecutionLocks.lockKey, LOCK_KEY));
        return true;
      }

      await db.insert(pushExecutionLocks).values({
        lockKey: LOCK_KEY,
        lockedAt: now,
        expiresAt,
      });

      return true;
    } catch (err) {
      console.warn("[PushDispatcher] Error acquiring execution lock:", err);
      return true; // Fallback: allow execution if DB lock check fails
    }
  }

  /** Release distributed execution lock */
  private static async releaseExecutionLock(): Promise<void> {
    try {
      await db.delete(pushExecutionLocks).where(eq(pushExecutionLocks.lockKey, LOCK_KEY));
    } catch (err) {
      console.warn("[PushDispatcher] Error releasing execution lock:", err);
    }
  }
}
