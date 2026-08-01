"use server";

import { db } from "@/lib/db/client";
import { shifts } from "@/lib/db/schema/shifts";
import { eq, and } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import type { PersonalShift, ShiftType, ShiftStatus, ShiftMood } from "@/lib/store/types";
import { getOrCreateAuthUser } from "@/lib/services/user-service";

/**
 * Server action to fetch shifts directly from Neon PostgreSQL
 * strictly scoped to the authenticated user's ID.
 */
export async function getShiftsAction(): Promise<{ success: boolean; data?: PersonalShift[]; error?: string }> {
  try {
    const user = await getOrCreateAuthUser();
    if (!user) {
      return { success: true, data: [] };
    }

    const records = await db
      .select()
      .from(shifts)
      .where(eq(shifts.userId, user.id));

    const formattedShifts: PersonalShift[] = records.map((r) => {
      let segments = undefined;
      if (r.segments) {
        try {
          const parsed = JSON.parse(r.segments);
          if (Array.isArray(parsed) && parsed.length > 0) {
            segments = parsed;
          }
        } catch {
          segments = undefined;
        }
      }

      return {
        id: r.id,
        userId: user.id,
        date: r.date,
        dateLabel: r.dateLabel,
        hospital: r.hospital,
        department: r.department,
        shiftType: r.shiftType as ShiftType,
        shiftName: r.shiftName || undefined,
        scheduledStart: r.scheduledStart,
        scheduledEnd: r.scheduledEnd,
        actualStart: r.actualStart || undefined,
        actualEnd: r.actualEnd || undefined,
        breakMinutes: r.breakMinutes || undefined,
        mood: (r.mood as ShiftMood) || undefined,
        notes: r.notes || undefined,
        status: r.status as ShiftStatus,
        segments,
        reminderScheduledTime: r.reminderScheduledTime || undefined,
        lastReminderAt: r.lastReminderAt || undefined,
        lastReminderResponse: (r.lastReminderResponse as "confirmed" | "transferred") || undefined,
      };
    });

    return { success: true, data: formattedShifts };
  } catch (err) {
    console.error("Failed to fetch shifts from Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

/**
 * Server action to save/upsert a shift into Neon PostgreSQL
 * strictly attached to the authenticated user's ID.
 */
export async function saveShiftAction(shift: PersonalShift): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getOrCreateAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    const isUUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(shift.id);
    const validId = isUUID ? shift.id : crypto.randomUUID();

    const payload = {
      id: validId,
      userId: user.id,
      date: shift.date,
      dateLabel: shift.dateLabel,
      hospital: shift.hospital,
      department: shift.department,
      shiftType: shift.shiftType,
      shiftName: shift.shiftName || null,
      scheduledStart: shift.scheduledStart,
      scheduledEnd: shift.scheduledEnd,
      actualStart: shift.actualStart || null,
      actualEnd: shift.actualEnd || null,
      breakMinutes: shift.breakMinutes || null,
      mood: shift.mood || null,
      notes: shift.notes || null,
      status: shift.status,
      segments: shift.segments ? JSON.stringify(shift.segments) : null,
      reminderScheduledTime: shift.reminderScheduledTime || null,
      lastReminderAt: shift.lastReminderAt || null,
      lastReminderResponse: shift.lastReminderResponse || null,
      updatedAt: new Date(),
    };

    // Upsert shift into Neon DB
    await db
      .insert(shifts)
      .values(payload)
      .onConflictDoUpdate({
        target: shifts.id,
        set: {
          userId: user.id,
          hospital: payload.hospital,
          department: payload.department,
          shiftType: payload.shiftType,
          shiftName: payload.shiftName,
          scheduledStart: payload.scheduledStart,
          scheduledEnd: payload.scheduledEnd,
          actualStart: payload.actualStart,
          actualEnd: payload.actualEnd,
          mood: payload.mood,
          notes: payload.notes,
          status: payload.status,
          segments: payload.segments,
          reminderScheduledTime: payload.reminderScheduledTime,
          lastReminderAt: payload.lastReminderAt,
          lastReminderResponse: payload.lastReminderResponse,
          updatedAt: payload.updatedAt,
        },
      });

    try {
      revalidatePath("/");
      revalidatePath("/calendar");
      revalidatePath("/journal");
    } catch {
      // Ignore static generation store error in non-HTTP contexts
    }

    return { success: true };
  } catch (err) {
    console.error("Failed to save shift to Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}

/**
 * Server action to delete a shift from Neon PostgreSQL
 * strictly verified against ownership (id AND userId).
 */
export async function deleteShiftAction(shiftId: string): Promise<{ success: boolean; error?: string }> {
  try {
    const user = await getOrCreateAuthUser();
    if (!user) {
      return { success: false, error: "Unauthorized" };
    }

    await db
      .delete(shifts)
      .where(and(eq(shifts.id, shiftId), eq(shifts.userId, user.id)));

    try {
      revalidatePath("/");
      revalidatePath("/calendar");
      revalidatePath("/journal");
    } catch {
      // Ignore static generation store error in non-HTTP contexts
    }

    return { success: true };
  } catch (err) {
    console.error("Failed to delete shift from Neon DB:", err);
    return { success: false, error: err instanceof Error ? err.message : "Unknown error" };
  }
}
