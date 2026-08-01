import type { PersonalShift } from "@/lib/store/types";
import { getShiftStartMs, getExpectedEndTimeMs } from "@/features/shifts/utils/shift-time-utils";

/**
 * Dynamically derives the halfway reminder timestamp in milliseconds from the shift's single source of truth.
 * Supports manual start, scheduled start/end (2-min, 6-hr, 8-hr, 12-hr, 24-hr, overnight shifts).
 */
export function getHalfwayReminderTimeMs(shift: PersonalShift): number | null {
  if (!shift) return null;

  const startMs = getShiftStartMs(shift);
  const endMs = getExpectedEndTimeMs(shift);

  if (!startMs || !endMs || endMs <= startMs) return null;

  const durationMs = endMs - startMs;
  return startMs + Math.round(durationMs / 2);
}

/**
 * Calculates halfway reminder time ISO string for a given start time & expected duration.
 */
export function calculateHalfwayReminderTime(
  actualStartIsoOrDate?: string,
  expectedDurationHours: number = 12
): string {
  const baseTime = actualStartIsoOrDate ? new Date(actualStartIsoOrDate) : new Date();
  const validBase = isNaN(baseTime.getTime()) ? new Date() : baseTime;
  const halfwayMs = (expectedDurationHours / 2) * 60 * 60 * 1000;
  const reminderTime = new Date(validBase.getTime() + halfwayMs);
  return reminderTime.toISOString();
}

/**
 * Checks if a soft mid-shift reminder is due for the given shift.
 * Dynamically derives halfway timestamp from shift source of truth.
 * Returns true if:
 * 1. Shift is active (or scheduled for today and reached/passed start time)
 * 2. Current time >= dynamically calculated halfway timestamp
 * 3. Shift has NOT had a reminder response yet (lastReminderAt/Response is empty)
 */
export function isReminderDue(shift?: PersonalShift): boolean {
  if (!shift || shift.status !== "active") return false;
  if (shift.lastReminderAt || shift.lastReminderResponse) return false;

  const halfwayMs = getHalfwayReminderTimeMs(shift);
  if (!halfwayMs || isNaN(halfwayMs)) return false;

  return Date.now() >= halfwayMs;
}

/**
 * Formats elapsed worked time in natural human language for conversational reminder dialog.
 * E.g. "less than a minute", "6 minutes", "1 hour", "2 hours 15 minutes"
 */
export function formatElapsedWorkedHours(shift: PersonalShift): string {
  const startMs = getShiftStartMs(shift);

  let elapsedMins = 0;
  if (startMs && startMs > 0) {
    const diffMs = Math.max(0, Date.now() - startMs);
    elapsedMins = Math.floor(diffMs / (60 * 1000));
  } else {
    const durationHours = shift.expectedDurationHours || 12;
    elapsedMins = Math.round((durationHours / 2) * 60);
  }

  if (elapsedMins < 1) {
    return "less than a minute";
  }

  const hours = Math.floor(elapsedMins / 60);
  const minutes = elapsedMins % 60;

  if (hours === 0) {
    return `${minutes} minute${minutes === 1 ? "" : "s"}`;
  }

  if (minutes === 0) {
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }

  const hourStr = `${hours} hour${hours === 1 ? "" : "s"}`;
  const minStr = `${minutes} minute${minutes === 1 ? "" : "s"}`;
  return `${hourStr} ${minStr}`;
}
