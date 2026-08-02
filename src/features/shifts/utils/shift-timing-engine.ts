// Shiftly Single Source of Truth Timing Engine — ShiftTimingEngine
// Unifies expected finish time, reminder timestamps, planned/worked durations, department durations, and progress calculations.

import type { PersonalShift, DepartmentSegment } from "@/lib/store/types";
import {
  parseTimeToMinutes,
  parseTimestampMs,
  getShiftStartMs,
  getShiftDurationMinutes,
  getShiftActualDurationSeconds,
  getShiftDurationForUI,
  getExpectedEndTimeMs,
  getExpectedEndTime,
  formatTime12,
  formatExactWorkedDuration,
  formatSmartWorkedDuration,
  formatSmartRemainingTime,
  getShiftLiveStats,
  type LiveShiftStats,
} from "./shift-time-utils";

export class ShiftTimingEngine {
  /** Get shift start timestamp in ms */
  public static getShiftStartMs(shift: Partial<PersonalShift>): number {
    return getShiftStartMs(shift);
  }

  /** Get shift expected finish timestamp in ms */
  public static getExpectedEndTimeMs(shift: Partial<PersonalShift>): number {
    return getExpectedEndTimeMs(shift);
  }

  /** Get shift expected finish time formatted as 12h string (e.g. "06:29 AM") */
  public static getExpectedEndTime(shift: Partial<PersonalShift>): string {
    return getExpectedEndTime(shift);
  }

  /** Get planned duration in minutes */
  public static getPlannedDurationMinutes(shift: Partial<PersonalShift>): number {
    return getShiftDurationMinutes(shift);
  }

  /** Get planned duration in hours */
  public static getPlannedDurationHours(shift: Partial<PersonalShift>): number {
    return getShiftDurationMinutes(shift) / 60;
  }

  /** Get actual worked duration in seconds */
  public static getWorkedDurationSeconds(shift?: Partial<PersonalShift>): number {
    return getShiftActualDurationSeconds(shift);
  }

  /** Get worked duration formatted for UI (e.g. "12h" or "12h 30m") */
  public static getWorkedDurationString(shift: PersonalShift): string {
    const seconds = getShiftDurationForUI(shift);
    return formatExactWorkedDuration(seconds);
  }

  /** Get department segment duration in seconds */
  public static getDepartmentDurationSeconds(
    segment: DepartmentSegment,
    fallbackDateIso?: string,
    nowMs: number = Date.now()
  ): number {
    if (!segment || !segment.startTime) return 0;
    const startMs = parseTimestampMs(segment.startTime, fallbackDateIso);
    if (!startMs) return 0;
    const endMs = segment.endTime ? parseTimestampMs(segment.endTime, fallbackDateIso) : nowMs;
    if (!endMs || endMs < startMs) return 0;
    return Math.floor((endMs - startMs) / 1000);
  }

  /**
   * Calculates progress percentage (0..100) of an active shift based on current time.
   */
  public static getProgressPercentage(shift: Partial<PersonalShift>, nowMs: number = Date.now()): number {
    if (!shift || shift.status !== "active") return 0;

    const startMs = this.getShiftStartMs(shift);
    const endMs = this.getExpectedEndTimeMs(shift);

    if (!startMs || !endMs || endMs <= startMs) return 0;
    if (nowMs <= startMs) return 0;
    if (nowMs >= endMs) return 100;

    const totalMs = endMs - startMs;
    const elapsedMs = nowMs - startMs;
    return Math.min(100, Math.max(0, Math.round((elapsedMs / totalMs) * 100)));
  }

  /** Dynamically derives halfway reminder timestamp in ms */
  public static getHalfwayReminderTimeMs(shift: Partial<PersonalShift>): number | null {
    if (!shift) return null;
    const startMs = this.getShiftStartMs(shift);
    const endMs = this.getExpectedEndTimeMs(shift);

    if (!startMs || !endMs || endMs <= startMs) return null;

    const durationMs = endMs - startMs;
    return startMs + Math.round(durationMs / 2);
  }

  /** Calculates halfway reminder time ISO string from start time and expected duration */
  public static calculateHalfwayReminderTime(
    actualStartIsoOrDate?: string,
    expectedDurationHours: number = 12
  ): string {
    const baseTime = actualStartIsoOrDate ? new Date(actualStartIsoOrDate) : new Date();
    const validBase = isNaN(baseTime.getTime()) ? new Date() : baseTime;
    const halfwayMs = (expectedDurationHours / 2) * 60 * 60 * 1000;
    return new Date(validBase.getTime() + halfwayMs).toISOString();
  }

  /** Checks if a soft mid-shift reminder is due */
  public static isReminderDue(shift?: PersonalShift, nowMs: number = Date.now()): boolean {
    if (!shift || shift.status !== "active") return false;
    if (shift.lastReminderAt || shift.lastReminderResponse) return false;

    const halfwayMs = this.getHalfwayReminderTimeMs(shift);
    if (!halfwayMs || isNaN(halfwayMs)) return false;

    return nowMs >= halfwayMs;
  }

  /** Get live shift statistics for home active shift card */
  public static getLiveStats(shift: PersonalShift, nowMs: number = Date.now()): LiveShiftStats {
    return getShiftLiveStats(shift, nowMs);
  }

  /** Format timestamp to 12-hour string */
  public static formatTime12(timestampMs: number): string {
    return formatTime12(timestampMs);
  }

  /** Format exact duration from seconds */
  public static formatExactWorkedDuration(diffSec: number): string {
    return formatExactWorkedDuration(diffSec);
  }

  /** Format smart worked duration for live shift timer */
  public static formatSmartWorkedDuration(elapsedSec: number): string {
    return formatSmartWorkedDuration(elapsedSec);
  }

  /** Format smart remaining time */
  public static formatSmartRemainingTime(remainingSec: number): string {
    return formatSmartRemainingTime(remainingSec);
  }

  /** Parse time string to minutes */
  public static parseTimeToMinutes(timeStr?: string): number | null {
    return parseTimeToMinutes(timeStr);
  }
}
