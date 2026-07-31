import type { PersonalShift } from "@/lib/store/types";

/**
 * Calculates halfway reminder time for an active shift.
 * Halfway = Start Time + (Expected Duration in Hours / 2).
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
 * Returns true if:
 * 1. Shift status is "active"
 * 2. Shift has a reminderScheduledTime set
 * 3. Current time is >= reminderScheduledTime
 * 4. Shift has NOT had a reminder response yet (lastReminderAt is undefined)
 */
export function isReminderDue(shift?: PersonalShift): boolean {
  if (!shift || shift.status !== "active") return false;
  if (shift.lastReminderAt || shift.lastReminderResponse) return false;
  if (!shift.reminderScheduledTime) return false;

  const scheduledTime = new Date(shift.reminderScheduledTime).getTime();
  if (isNaN(scheduledTime)) return false;

  return Date.now() >= scheduledTime;
}

/**
 * Formats elapsed worked hours string for conversational reminder dialog.
 * E.g. "about 6 hours" or "about 4 hours"
 */
export function formatElapsedWorkedHours(shift: PersonalShift): string {
  const durationHours = shift.expectedDurationHours || 12;
  const halfwayHours = Math.round(durationHours / 2);

  if (shift.actualStart) {
    const startTime = new Date(shift.actualStart).getTime();
    if (!isNaN(startTime)) {
      const elapsedMins = Math.max(0, Math.floor((Date.now() - startTime) / (60 * 1000)));
      const elapsedHours = Math.round(elapsedMins / 60);
      if (elapsedHours > 0) {
        return `about ${elapsedHours} hour${elapsedHours === 1 ? "" : "s"}`;
      }
    }
  }

  return `about ${halfwayHours} hour${halfwayHours === 1 ? "" : "s"}`;
}
