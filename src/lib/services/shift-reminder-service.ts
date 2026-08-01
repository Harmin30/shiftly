import type { PersonalShift } from "@/lib/store/types";

/**
 * Parses time string (e.g. "08:00 AM", "08:00", "20:30") into 24-hour hours and minutes.
 */
function parseTimeHoursMinutes(timeStr?: string): { hours: number; minutes: number } | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3] ? match[3].toUpperCase() : null;

  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;

  if (isNaN(hours) || isNaN(minutes)) return null;
  return { hours, minutes };
}

/**
 * Dynamically derives the halfway reminder timestamp in milliseconds from the shift's single source of truth.
 * Supports manual start, scheduled start/end (2-min, 6-hr, 8-hr, 12-hr, 24-hr, overnight shifts).
 */
export function getHalfwayReminderTimeMs(shift: PersonalShift): number | null {
  if (!shift) return null;

  let startTimeMs: number | null = null;

  // 1. Determine start timestamp
  if (shift.actualStart) {
    const parsedStart = new Date(shift.actualStart).getTime();
    if (!isNaN(parsedStart)) {
      startTimeMs = parsedStart;
    }
  }

  if (!startTimeMs && shift.date && shift.scheduledStart) {
    const parsedStartHM = parseTimeHoursMinutes(shift.scheduledStart);
    if (parsedStartHM) {
      const startDate = new Date(`${shift.date}T00:00:00`);
      startDate.setHours(parsedStartHM.hours, parsedStartHM.minutes, 0, 0);
      if (!isNaN(startDate.getTime())) {
        startTimeMs = startDate.getTime();
      }
    }
  }

  if (!startTimeMs && shift.reminderScheduledTime) {
    const fallback = new Date(shift.reminderScheduledTime).getTime();
    if (!isNaN(fallback)) return fallback;
  }

  if (!startTimeMs) return null;

  // 2. Determine duration in milliseconds
  let durationMs: number = (shift.expectedDurationHours || 12) * 60 * 60 * 1000;

  if (shift.scheduledStart && shift.scheduledEnd) {
    const startHM = parseTimeHoursMinutes(shift.scheduledStart);
    const endHM = parseTimeHoursMinutes(shift.scheduledEnd);
    if (startHM && endHM) {
      const startMins = startHM.hours * 60 + startHM.minutes;
      let endMins = endHM.hours * 60 + endHM.minutes;
      if (endMins <= startMins) {
        endMins += 24 * 60; // Overnight or 24hr shift
      }
      const diffMins = endMins - startMins;
      if (diffMins > 0) {
        durationMs = diffMins * 60 * 1000;
      }
    }
  }

  // Halfway timestamp = Start Time + (Duration / 2)
  return startTimeMs + Math.round(durationMs / 2);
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
  if (!shift || shift.status === "completed") return false;
  if (shift.lastReminderAt || shift.lastReminderResponse) return false;

  const halfwayMs = getHalfwayReminderTimeMs(shift);
  if (!halfwayMs || isNaN(halfwayMs)) return false;

  return Date.now() >= halfwayMs;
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
