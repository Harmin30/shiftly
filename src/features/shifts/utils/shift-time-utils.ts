import type { PersonalShift, ShiftStatus } from "@/lib/store/types";

export interface TimeIntervalMs {
  startMs: number;
  endMs: number;
}

export interface LiveShiftStats {
  checkedInLabel: string;
  expectedFinishLabel: string;
  expectedDurationLabel: string;
  elapsedLabel: string;
  remainingLabel: string;
}

/**
 * Parses time string (e.g. "08:00 AM", "08:00", "20:30", "12:29 AM") into minutes from midnight (0..1439).
 */
export function parseTimeToMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const match = timeStr.trim().match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[4] ? match[4].toUpperCase() : null;

  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;

  if (isNaN(hours) || isNaN(minutes) || hours < 0 || hours > 23 || minutes < 0 || minutes > 59) {
    return null;
  }

  return hours * 60 + minutes;
}

/**
 * Helper to convert ISO string or time string + date into timestamp in ms.
 * Guarantees consistent local timezone parsing across all date representations.
 */
export function parseTimestampMs(timeStr?: string, fallbackDateIso?: string): number | null {
  if (!timeStr) return null;

  // Handle ISO timestamp
  if (timeStr.includes("T")) {
    const d = new Date(timeStr);
    return !isNaN(d.getTime()) ? d.getTime() : null;
  }

  // Handle 12-hour or 24-hour time string (e.g. "12:29 AM", "08:00")
  const minutes = parseTimeToMinutes(timeStr);
  if (minutes === null) return null;

  const dateStr = fallbackDateIso || new Date().toISOString().split("T")[0];
  const parts = dateStr.split("-").map(Number);
  if (parts.length < 3 || parts.some(isNaN)) return null;

  const [yyyy, mm, dd] = parts;
  const hours = Math.floor(minutes / 60);
  const mins = minutes % 60;
  const localDate = new Date(yyyy, mm - 1, dd, hours, mins, 0, 0);
  return localDate.getTime();
}

/**
 * Get shift start timestamp in ms.
 */
export function getShiftStartMs(shift: Partial<PersonalShift>): number {
  if (shift.actualStart) {
    const act = parseTimestampMs(shift.actualStart, shift.date);
    if (act) return act;
  }

  if (shift.scheduledStart && shift.date) {
    const sched = parseTimestampMs(shift.scheduledStart, shift.date);
    if (sched) return sched;
  }

  if (shift.date) {
    const parts = shift.date.split("-").map(Number);
    if (parts.length === 3 && !parts.some(isNaN)) {
      const d = new Date(parts[0], parts[1] - 1, parts[2], 0, 0, 0, 0);
      if (!isNaN(d.getTime())) return d.getTime();
    }
  }

  return 0;
}

/**
 * Get shift duration in minutes.
 */
/**
 * Get shift duration in minutes.
 * Priority order:
 * 1. Difference between scheduledStart and scheduledEnd (if valid)
 * 2. expectedDurationHours
 * 3. Default fallback (12 hours)
 */
export function getShiftDurationMinutes(shift: Partial<PersonalShift>): number {
  const sMins = parseTimeToMinutes(shift.scheduledStart);
  let eMins = parseTimeToMinutes(shift.scheduledEnd);

  if (sMins !== null && eMins !== null && sMins !== eMins) {
    if (eMins < sMins) eMins += 24 * 60; // Overnight
    const diff = eMins - sMins;
    if (diff > 0) return diff;
  }

  if (shift.expectedDurationHours && shift.expectedDurationHours > 0) {
    return Math.round(shift.expectedDurationHours * 60);
  }

  return 12 * 60; // Default 12 hours
}

/**
 * Formats duration in seconds to exact human string (to the second when applicable).
/**
 * Single Shared Duration Formatter (Single Source of Truth)
 *
 * Formatting rules:
 * - If total duration < 1 hour (< 3600s):
 *     - < 60 sec: "45 sec"
 *     - ≥ 60 sec: "2m 08s", "6m 11s", "58m 43s"
 * - If total duration ≥ 1 hour (≥ 3600s):
 *     - "1h 03m", "2h 41m", "12h 15m" (no seconds once hours are shown)
 */
export function formatExactWorkedDuration(diffSec: number): string {
  const totalSec = Math.max(0, Math.floor(diffSec));

  if (totalSec < 3600) {
    if (totalSec < 60) {
      return `${totalSec} sec`;
    }
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return `${mins}m ${secs.toString().padStart(2, "0")}s`;
  }

  const hours = Math.floor(totalSec / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  return `${hours}h ${mins.toString().padStart(2, "0")}m`;
}

/**
 * Single source of truth helper returning actual worked duration in seconds.
 * For completed shifts: calculates sum of department segments (or actualEnd - actualStart) minus break.
 * For active shifts: calculates sum of completed department segments + current running department segment (now - startTime) minus break.
 */
export function getShiftActualDurationSeconds(shift?: Partial<PersonalShift>, nowMs: number = Date.now()): number {
  if (!shift) return 0;

  const breakSec = (shift.breakMinutes || 0) * 60;

  // 1. If shift has department segments, sum up all segment durations (completed + current running)
  if (shift.segments && shift.segments.length > 0) {
    let totalSec = 0;
    shift.segments.forEach((seg) => {
      if (!seg || !seg.startTime) return;
      const sMs = parseTimestampMs(seg.startTime, shift.date) || new Date(seg.startTime).getTime();
      const eMs = seg.endTime
        ? (parseTimestampMs(seg.endTime, shift.date) || new Date(seg.endTime).getTime())
        : (shift.status === "active" || shift.status === "on_break" ? nowMs : (shift.actualEnd ? (parseTimestampMs(shift.actualEnd, shift.date) || nowMs) : nowMs));
      if (sMs && eMs && eMs >= sMs) {
        totalSec += Math.floor((eMs - sMs) / 1000);
      }
    });
    if (totalSec > 0) {
      return Math.max(0, totalSec - breakSec);
    }
  }

  // 2. If shift is completed or has actualEnd
  if (shift.status === "completed" || shift.actualEnd) {
    const startMs = getShiftStartMs(shift);
    const endMs = shift.actualEnd
      ? (parseTimestampMs(shift.actualEnd, shift.date) || nowMs)
      : nowMs;

    if (startMs && endMs && endMs >= startMs) {
      return Math.max(0, Math.floor((endMs - startMs) / 1000) - breakSec);
    }
  }

  // 3. Active shift running currently
  const startMs = getShiftStartMs(shift);
  if (startMs && startMs > 0) {
    return Math.max(0, Math.floor((nowMs - startMs) / 1000) - breakSec);
  }

  return 0;
}

/**
 * Canonical Single Source of Truth for Shift Duration (in seconds).
 * Centralizes data calculation (raw numeric seconds), keeping formatting separate.
 *
 * Rules:
 * - Upcoming / Active / On Break: Returns planned/expected duration (in seconds).
 * - Completed:
 *    1. Actual worked duration from actualEnd - actualStart (or department segment sum) minus break.
 *    2. Fallback to planned/scheduled duration if actual timestamps are missing.
 */
export function getShiftDurationForUI(shift?: Partial<PersonalShift>): number {
  if (!shift) return 0;

  const status = shift.status === "on_break" ? "active" : shift.status;

  if (status === "completed") {
    // 1. Calculate from actual timestamps / segments if explicitly present
    if (shift.actualEnd || (shift.segments && shift.segments.length > 0)) {
      const actualSec = getShiftActualDurationSeconds(shift);
      if (actualSec > 0) return actualSec;
    }

    // 2. Fallback to planned/scheduled duration if actualEnd/segments are missing
    return getShiftDurationMinutes(shift) * 60;
  }

  // Active / Upcoming / Scheduled / Missed / Cancelled: Planned duration
  return getShiftDurationMinutes(shift) * 60;
}

/**
 * Single source of truth helper returning completed shift formatted worked duration string.
 */
export function getCompletedShiftDuration(shift: PersonalShift): string {
  const seconds = getShiftDurationForUI(shift);
  return formatExactWorkedDuration(seconds);
}

/**
 * Single source of truth helper returning expected completion timestamp in ms.
 */
export function getExpectedEndTimeMs(shift: Partial<PersonalShift>): number {
  if (shift.actualEnd) {
    const actEndMs = parseTimestampMs(shift.actualEnd, shift.date);
    if (actEndMs) return actEndMs;
  }

  if (shift.expectedEnd) {
    const expEndMs = parseTimestampMs(shift.expectedEnd, shift.date);
    if (expEndMs) return expEndMs;
  }

  const startMs = getShiftStartMs(shift);
  const durationMs = getShiftDurationMinutes(shift) * 60 * 1000;
  return startMs + durationMs;
}

/**
 * Single source of truth helper returning expected completion as formatted 12h time string (e.g. "06:29 AM").
 */
export function getExpectedEndTime(shift: Partial<PersonalShift>): string {
  const ms = getExpectedEndTimeMs(shift);
  return formatTime12(ms);
}

/**
 * Get scheduled interval from scheduledStart and scheduledEnd.
 */
export function getScheduledInterval(shift: Partial<PersonalShift>): TimeIntervalMs {
  const startMs = parseTimestampMs(shift.scheduledStart, shift.date) || getShiftStartMs(shift);
  const sMins = parseTimeToMinutes(shift.scheduledStart);
  let eMins = parseTimeToMinutes(shift.scheduledEnd);

  let durationMs = 12 * 60 * 60 * 1000;
  if (sMins !== null && eMins !== null) {
    if (eMins <= sMins) eMins += 24 * 60;
    durationMs = (eMins - sMins) * 60 * 1000;
  } else if (shift.expectedDurationHours) {
    durationMs = shift.expectedDurationHours * 60 * 60 * 1000;
  }

  return {
    startMs,
    endMs: startMs + durationMs,
  };
}

/**
 * Get actual interval from actualStart and (actualEnd || expectedEnd).
 */
export function getActualInterval(shift: Partial<PersonalShift>): TimeIntervalMs {
  const startMs = getShiftStartMs(shift);
  const endMs = getExpectedEndTimeMs(shift);
  return { startMs, endMs };
}

/**
 * Classifier to return shift status.
 */
export function getShiftState(shift: Partial<PersonalShift>): ShiftStatus {
  if (!shift.status) return "upcoming";
  if (shift.status === "on_break") return "active";
  return shift.status;
}

/**
 * Decides whether to use scheduled or actual interval based on shift state.
 */
export function getEffectiveInterval(shift: Partial<PersonalShift>): TimeIntervalMs {
  const state = getShiftState(shift);
  if (state === "active" || state === "completed") {
    return getActualInterval(shift);
  }
  return getScheduledInterval(shift);
}

/**
 * Centralized overlap detection engine.
 * Rule: Two shifts overlap IF AND ONLY IF candidate.start < existing.end AND candidate.end > existing.start.
 * Touching endpoints (start === end) is NOT an overlap.
 * Only compares against Upcoming and Active shifts.
 */
export function doesShiftOverlap(
  existingShift: Partial<PersonalShift>,
  candidateShift: Partial<PersonalShift>
): boolean {
  // 1. Exclude self if editing
  if (existingShift.id && candidateShift.id && existingShift.id === candidateShift.id) {
    return false;
  }

  // 2. Overlap only checks against Upcoming and Active shifts
  const existingState = getShiftState(existingShift);
  if (existingState !== "upcoming" && existingState !== "active") {
    return false;
  }

  const candidateState = getShiftState(candidateShift);
  if (candidateState === "cancelled" || candidateState === "completed" || candidateState === "missed") {
    return false;
  }

  // 3. Obtain effective intervals
  const existingInterval = getEffectiveInterval(existingShift);
  const candidateInterval = getEffectiveInterval(candidateShift);

  // 4. Strict interval comparison: start < end AND end > start
  return (
    candidateInterval.startMs < existingInterval.endMs &&
    candidateInterval.endMs > existingInterval.startMs
  );
}

/**
 * Formats timestamp to 12-hour AM/PM string (e.g. "06:29 AM").
 */
export function formatTime12(timestampMs: number): string {
  if (!timestampMs || isNaN(timestampMs)) return "--:--";
  const d = new Date(timestampMs);
  return d.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

/**
 * Dynamic smart worked duration formatter for Live Shift hero timer:
 * - Less than 1 hour: "18m 42s"
 * - 1 hour+: "1h 18m 42s"
 * - 10 hours+: "10h 18m 42s"
 * - 1 day+: "1d 3h 18m"
 * Never displays unnecessary leading zeros.
 */
export function formatSmartWorkedDuration(elapsedSec: number): string {
  return formatExactWorkedDuration(elapsedSec);
}

/**
 * Dynamic smart remaining time formatter:
 * - Less than 1 hour: "58m 42s"
 * - More than 1 hour: "5h 18m 42s"
 * - More than 1 day: "1d 4h 18m"
 * Never displays unnecessary leading zeros or unneeded units.
 */
export function formatSmartRemainingTime(remainingSec: number): string {
  if (remainingSec <= 0) return "0m 00s";

  const days = Math.floor(remainingSec / (24 * 3600));
  const hours = Math.floor((remainingSec % (24 * 3600)) / 3600);
  const minutes = Math.floor((remainingSec % 3600) / 60);
  const seconds = remainingSec % 60;

  if (days > 0) {
    return `${days}d ${hours}h ${minutes}m`;
  }
  if (hours > 0) {
    return `${hours}h ${minutes}m ${String(seconds).padStart(2, "0")}s`;
  }
  return `${minutes}m ${String(seconds).padStart(2, "0")}s`;
}

/**
 * Calculates live formatted statistics for active shift card:
 * Checked in, Expected Finish, Expected Duration, Elapsed, Remaining.
 */
export function getShiftLiveStats(shift: PersonalShift, nowMs: number = Date.now()): LiveShiftStats {
  const startMs = getShiftStartMs(shift);
  const endMs = getExpectedEndTimeMs(shift);
  const durationMins = getShiftDurationMinutes(shift);
  const hours = Math.floor(durationMins / 60);
  const mins = durationMins % 60;
  const expectedDurationLabel = hours > 0
    ? (mins > 0 ? `${hours} hr ${mins} min` : `${hours} hr`)
    : `${mins} min`;

  const checkedInLabel = shift.actualStart
    ? (shift.actualStart.includes("T") ? formatTime12(startMs) : shift.actualStart)
    : (shift.scheduledStart || "Started");

  const expectedFinishLabel = formatTime12(endMs);

  const elapsedDiffSec = Math.max(0, Math.floor((nowMs - startMs) / 1000));
  const elapsedH = Math.floor(elapsedDiffSec / 3600);
  const elapsedM = Math.floor((elapsedDiffSec % 3600) / 60);
  const elapsedLabel = `${String(elapsedH).padStart(2, "0")}:${String(elapsedM).padStart(2, "0")}`;

  const remainingDiffSec = Math.max(0, Math.floor((endMs - nowMs) / 1000));
  const remainingLabel = formatSmartRemainingTime(remainingDiffSec);

  return {
    checkedInLabel,
    expectedFinishLabel,
    expectedDurationLabel,
    elapsedLabel,
    remainingLabel,
  };
}
