import type { PersonalShift } from "@/lib/store/types";
import { ShiftTimingEngine } from "@/features/shifts/utils/shift-timing-engine";

/**
 * Dynamically derives the halfway reminder timestamp in milliseconds from ShiftTimingEngine.
 */
export function getHalfwayReminderTimeMs(shift: PersonalShift): number | null {
  return ShiftTimingEngine.getHalfwayReminderTimeMs(shift);
}

/**
 * Calculates halfway reminder time ISO string for a given start time & expected duration.
 */
export function calculateHalfwayReminderTime(
  actualStartIsoOrDate?: string,
  expectedDurationHours: number = 12
): string {
  return ShiftTimingEngine.calculateHalfwayReminderTime(actualStartIsoOrDate, expectedDurationHours);
}

/**
 * Checks if a soft mid-shift reminder is due for the given shift via ShiftTimingEngine.
 */
export function isReminderDue(shift?: PersonalShift): boolean {
  return ShiftTimingEngine.isReminderDue(shift);
}

/**
 * Formats elapsed worked time in natural human language for conversational reminder dialog.
 * E.g. "less than a minute", "6 minutes", "1 hour", "2 hours 15 minutes"
 */
export function formatElapsedWorkedHours(shift: PersonalShift): string {
  const startMs = ShiftTimingEngine.getShiftStartMs(shift);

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
