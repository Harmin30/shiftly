import { NextResponse } from "next/server";
import { PushDispatcherService } from "@/lib/services/push-dispatcher-service";

export const dynamic = "force-dynamic";

/**
 * Cron trigger endpoint (Provider-agnostic).
 * Callable by Vercel Cron, QStash, Cloud Scheduler, or custom serverless tasks.
 */
export async function GET(request: Request) {
  try {
    const authHeader = request.headers.get("authorization");
    const cronSecret = process.env.CRON_SECRET;

    // Validate Authorization header if CRON_SECRET environment variable is configured
    if (cronSecret && authHeader !== `Bearer ${cronSecret}`) {
      return NextResponse.json({ error: "Unauthorized cron execution request" }, { status: 401 });
    }

    const result = await PushDispatcherService.dispatch();

    return NextResponse.json({
      success: result.success,
      metrics: result.metrics,
      error: result.error,
    });
  } catch (err) {
    console.error("[CronRoute] Push reminders cron failed:", err);
    return NextResponse.json(
      { success: false, error: err instanceof Error ? err.message : "Internal Cron Error" },
      { status: 500 }
    );
  }
}
