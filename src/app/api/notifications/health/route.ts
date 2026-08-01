import { NextResponse } from "next/server";
import { db } from "@/lib/db/client";
import { pushExecutionRuns, pushDeliveryLogs } from "@/lib/db/schema/push-deliveries";
import { pushSubscriptions } from "@/lib/db/schema/push-subscriptions";
import { shifts } from "@/lib/db/schema/shifts";
import { desc, eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

/**
 * Health & Diagnostics Endpoint for Notification System.
 * Reports execution run history, pending reminders, active endpoints, and error rates.
 */
export async function GET() {
  try {
    const nowIso = new Date().toISOString();

    // 1. Fetch latest execution runs
    const recentRuns = await db
      .select()
      .from(pushExecutionRuns)
      .orderBy(desc(pushExecutionRuns.createdAt))
      .limit(10);

    const lastRun = recentRuns[0] || null;

    // 2. Count active device push subscriptions
    const subCountResult = await db.select({ count: sql<number>`count(*)` }).from(pushSubscriptions);
    const activeSubscriptions = Number(subCountResult[0]?.count || 0);

    // 3. Count pending due reminders
    const pendingDueResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(shifts)
      .where(
        sql`status = 'active' AND reminder_scheduled_time IS NOT NULL AND reminder_scheduled_time <= ${nowIso}`
      );
    const pendingDueReminders = Number(pendingDueResult[0]?.count || 0);

    // 4. Count total delivered & expired notifications
    const deliveredLogsResult = await db
      .select({ count: sql<number>`count(*)` })
      .from(pushDeliveryLogs)
      .where(eq(pushDeliveryLogs.status, "delivered"));
    const totalDelivered = Number(deliveredLogsResult[0]?.count || 0);

    // Compute average duration over recent 10 runs
    const totalDuration = recentRuns.reduce((acc, r) => acc + (r.durationMs || 0), 0);
    const avgDurationMs = recentRuns.length > 0 ? Math.round(totalDuration / recentRuns.length) : 0;

    return NextResponse.json({
      status: "healthy",
      timestamp: new Date().toISOString(),
      diagnostics: {
        activeDeviceSubscriptions: activeSubscriptions,
        pendingDueReminders,
        totalDeliveredNotifications: totalDelivered,
        avgExecutionDurationMs: avgDurationMs,
        lastRun: lastRun
          ? {
              startedAt: lastRun.startedAt,
              finishedAt: lastRun.finishedAt,
              dueCount: lastRun.dueCount,
              deliveredCount: lastRun.deliveredCount,
              skippedCount: lastRun.skippedCount,
              failedCount: lastRun.failedCount,
              durationMs: lastRun.durationMs,
            }
          : null,
      },
      recentRunsHistory: recentRuns.map((r) => ({
        id: r.id,
        startedAt: r.startedAt,
        delivered: r.deliveredCount,
        failed: r.failedCount,
        durationMs: r.durationMs,
      })),
    });
  } catch (err) {
    console.error("[HealthRoute] Notification health check failed:", err);
    return NextResponse.json(
      { status: "unhealthy", error: err instanceof Error ? err.message : "Health check error" },
      { status: 500 }
    );
  }
}
