"use server";

import { db } from "@/lib/db/client";
import { leaves } from "@/lib/db/schema/leaves";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { LeaveEntry } from "@/lib/store/types";

/**
 * Fetch all leave entries from Neon PostgreSQL
 */
export async function getLeavesAction(): Promise<{ success: boolean; data?: LeaveEntry[]; error?: string }> {
  try {
    const records = await db.select().from(leaves);

    const formattedLeaves: LeaveEntry[] = records.map((r) => ({
      id: r.id,
      startDate: r.startDate,
      endDate: r.endDate,
      leaveType: r.leaveType,
      reason: r.reason || undefined,
      notes: r.notes || undefined,
      daysCount: r.daysCount,
      status: r.status,
    }));

    return { success: true, data: formattedLeaves };
  } catch (err) {
    console.error("Failed to fetch leaves from Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

/**
 * Save/upsert a leave entry in Neon PostgreSQL
 */
export async function saveLeaveAction(leave: LeaveEntry): Promise<{ success: boolean; error?: string }> {
  try {
    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(leave.id);
    const validId = isUUID ? leave.id : crypto.randomUUID();

    const payload = {
      id: validId,
      startDate: leave.startDate,
      endDate: leave.endDate,
      leaveType: leave.leaveType,
      reason: leave.reason || null,
      notes: leave.notes || null,
      daysCount: leave.daysCount,
      status: leave.status,
      updatedAt: new Date(),
    };

    await db
      .insert(leaves)
      .values(payload)
      .onConflictDoUpdate({
        target: leaves.id,
        set: {
          startDate: payload.startDate,
          endDate: payload.endDate,
          leaveType: payload.leaveType,
          reason: payload.reason,
          notes: payload.notes,
          daysCount: payload.daysCount,
          status: payload.status,
          updatedAt: payload.updatedAt,
        },
      });

    revalidatePath("/leave");
    revalidatePath("/journal");

    return { success: true };
  } catch (err) {
    console.error("Failed to save leave to Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

/**
 * Delete a leave entry from Neon PostgreSQL
 */
export async function deleteLeaveAction(leaveId: string): Promise<{ success: boolean; error?: string }> {
  try {
    await db.delete(leaves).where(eq(leaves.id, leaveId));

    revalidatePath("/leave");
    revalidatePath("/journal");

    return { success: true };
  } catch (err) {
    console.error("Failed to delete leave from Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
