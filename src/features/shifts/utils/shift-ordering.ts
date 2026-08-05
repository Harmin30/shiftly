import type { PersonalShift } from "@/lib/store/types";
import { getShiftStartMs, getExpectedEndTimeMs, parseTimestampMs } from "./shift-time-utils";

export const SHIFT_PRIORITY = {
  ONGOING: 0,
  UPCOMING: 1,
  COMPLETED: 2,
  OTHER: 3,
} as const;

/**
 * Predicate helper: checks if shift is currently ongoing / running.
 */
export function isOngoingShift(shift?: Partial<PersonalShift>): boolean {
  if (!shift || !shift.status) return false;
  return shift.status === "active" || shift.status === "on_break";
}

/**
 * Predicate helper: checks if shift is upcoming.
 */
export function isUpcomingShift(shift?: Partial<PersonalShift>): boolean {
  if (!shift || !shift.status) return false;
  return shift.status === "upcoming";
}

/**
 * Predicate helper: checks if shift is completed.
 */
export function isCompletedShift(shift?: Partial<PersonalShift>): boolean {
  if (!shift || !shift.status) return false;
  return shift.status === "completed";
}

/**
 * Predicate helper: checks if shift is missed.
 */
export function isMissedShift(shift?: Partial<PersonalShift>): boolean {
  if (!shift || !shift.status) return false;
  return shift.status === "missed";
}

/**
 * Predicate helper: checks if shift is cancelled.
 */
export function isCancelledShift(shift?: Partial<PersonalShift>): boolean {
  if (!shift || !shift.status) return false;
  return shift.status === "cancelled";
}

/**
 * Maps a shift to an explicit display priority rank:
 * 0 = Ongoing (Active / On Break)
 * 1 = Upcoming
 * 2 = Completed
 * 3 = Other (Missed / Cancelled / Unknown)
 */
export function getDisplayPriority(shift?: Partial<PersonalShift>): number {
  if (isOngoingShift(shift)) return SHIFT_PRIORITY.ONGOING;
  if (isUpcomingShift(shift)) return SHIFT_PRIORITY.UPCOMING;
  if (isCompletedShift(shift)) return SHIFT_PRIORITY.COMPLETED;
  return SHIFT_PRIORITY.OTHER;
}

/**
 * Helper to obtain completed end timestamp for a completed shift.
 * Uses actualEndTime ?? expectedEndTime.
 */
export function getCompletedEndTimeMs(shift: Partial<PersonalShift>): number {
  if (shift.actualEnd) {
    const parsed = parseTimestampMs(shift.actualEnd, shift.date);
    if (parsed) return parsed;
  }
  return getExpectedEndTimeMs(shift);
}

/**
 * Comparator function for two shifts.
 * 1. Priority rank (Ongoing = 0 -> Upcoming = 1 -> Completed = 2 -> Other = 3)
 * 2. Ongoing / Upcoming: start time ascending
 * 3. Completed: completion end time descending (latest completed first)
 * 4. Tie breakers: date, then id for guaranteed stable sorting between renders.
 */
export function compareShifts(a: PersonalShift, b: PersonalShift): number {
  const prioA = getDisplayPriority(a);
  const prioB = getDisplayPriority(b);

  if (prioA !== prioB) {
    return prioA - prioB;
  }

  // Same priority comparison
  if (prioA === SHIFT_PRIORITY.ONGOING || prioA === SHIFT_PRIORITY.UPCOMING) {
    const startA = getShiftStartMs(a);
    const startB = getShiftStartMs(b);
    if (startA !== startB) {
      return startA - startB;
    }
  } else if (prioA === SHIFT_PRIORITY.COMPLETED) {
    const endA = getCompletedEndTimeMs(a);
    const endB = getCompletedEndTimeMs(b);
    if (endA !== endB) {
      return endB - endA; // Latest completed first
    }
    const startA = getShiftStartMs(a);
    const startB = getShiftStartMs(b);
    if (startA !== startB) {
      return startB - startA;
    }
  } else {
    const startA = getShiftStartMs(a);
    const startB = getShiftStartMs(b);
    if (startA !== startB) {
      return startB - startA;
    }
  }

  // Stable Tie Breakers
  if (a.date && b.date && a.date !== b.date) {
    return a.date.localeCompare(b.date);
  }

  return (a.id || "").localeCompare(b.id || "");
}

/**
 * Centralized Single Source of Truth for Shift Priority Sorting.
 * Sorts shifts within a day or collection according to display priority rules:
 * - Ongoing shifts top
 * - Upcoming shifts next (time-sorted ascending)
 * - Completed shifts bottom (time-sorted descending by completion time)
 */
export function sortShiftsByDisplayPriority(shifts: PersonalShift[]): PersonalShift[] {
  if (!shifts || shifts.length <= 1) return shifts ? [...shifts] : [];
  return [...shifts].sort(compareShifts);
}

/**
 * Sorting helper for multi-day historical collections (e.g., Activity View).
 * Orders by Date descending first (newest date first), then applies display priority
 * within each date.
 */
export function sortShiftsByDateAndPriority(shifts: PersonalShift[]): PersonalShift[] {
  if (!shifts || shifts.length <= 1) return shifts ? [...shifts] : [];
  return [...shifts].sort((a, b) => {
    const dateComp = (b.date || "").localeCompare(a.date || "");
    if (dateComp !== 0) return dateComp;
    return compareShifts(a, b);
  });
}
