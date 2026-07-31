import type { PersonalShift, LeaveEntry } from "./types";

/**
 * Parses time string like "08:00 AM" or "08:02 AM" into minutes from midnight
 */
export function parseTimeToMinutes(timeStr?: string): number | null {
  if (!timeStr) return null;
  const match = timeStr.match(/^(\d{1,2}):(\d{2})(?:\s*(AM|PM))?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const period = match[3]?.toUpperCase();

  if (period) {
    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
  }

  return hours * 60 + minutes;
}

/**
 * Calculates worked hours for a shift based on actualStart and actualEnd (or scheduled fallback)
 */
export function calculateWorkedHours(shift: PersonalShift): number {
  const startMin = parseTimeToMinutes(shift.actualStart || shift.scheduledStart);
  const endMin = parseTimeToMinutes(shift.actualEnd || shift.scheduledEnd);

  if (startMin === null || endMin === null) return 12.0;

  let durationMin = endMin - startMin;
  if (durationMin < 0) {
    // Overnight shift crossing midnight (e.g. 8 PM to 8 AM)
    durationMin += 24 * 60;
  }

  const breakMin = shift.breakMinutes || 0;
  const netMin = Math.max(0, durationMin - breakMin);

  return parseFloat((netMin / 60).toFixed(2));
}

/**
 * Calculates overtime minutes for a shift
 */
export function calculateOvertimeMinutes(shift: PersonalShift): number {
  const schedStart = parseTimeToMinutes(shift.scheduledStart);
  const schedEnd = parseTimeToMinutes(shift.scheduledEnd);
  const actStart = parseTimeToMinutes(shift.actualStart);
  const actEnd = parseTimeToMinutes(shift.actualEnd);

  if (schedStart === null || schedEnd === null || !actStart || !actEnd) return 0;

  let scheduledDuration = schedEnd - schedStart;
  if (scheduledDuration < 0) scheduledDuration += 24 * 60;

  let actualDuration = actEnd - actStart;
  if (actualDuration < 0) actualDuration += 24 * 60;

  const overtime = Math.max(0, actualDuration - scheduledDuration);
  return overtime;
}

export interface MonthlySummary {
  monthHours: number;
  completedShiftsCount: number;
  overtimeHours: number;
  nightShiftsCount: number;
  leaveDaysCount: number;
}

export function getMonthlySummary(
  shifts: PersonalShift[],
  leaves: LeaveEntry[]
): MonthlySummary {
  const completedShifts = shifts.filter((s) => s.status === "completed");

  const monthHours = completedShifts.reduce((acc, s) => acc + calculateWorkedHours(s), 0);
  const overtimeMinutesTotal = completedShifts.reduce((acc, s) => acc + calculateOvertimeMinutes(s), 0);
  const nightShiftsCount = completedShifts.filter((s) => s.shiftType === "night").length;
  const leaveDaysCount = leaves.reduce((acc, l) => acc + l.daysCount, 0);

  return {
    monthHours: parseFloat(monthHours.toFixed(1)),
    completedShiftsCount: completedShifts.length,
    overtimeHours: parseFloat((overtimeMinutesTotal / 60).toFixed(1)),
    nightShiftsCount,
    leaveDaysCount,
  };
}
