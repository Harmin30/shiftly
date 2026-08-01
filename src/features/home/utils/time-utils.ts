/**
 * Time utility functions for Shiftly Home features.
 * Provides live seconds precision (HH:MM:SS format).
 */

export function parseTimeToSeconds(timeStr?: string): number | null {
  if (!timeStr) return null;

  // Handle ISO timestamp
  if (timeStr.includes("T")) {
    const d = new Date(timeStr);
    if (isNaN(d.getTime())) return null;
    return d.getHours() * 3600 + d.getMinutes() * 60 + d.getSeconds();
  }

  // Handle HH:MM:SS AM/PM or HH:MM AM/PM
  const match = timeStr.match(/^(\d{1,2}):(\d{2})(?::(\d{2}))?\s*(AM|PM)?$/i);
  if (!match) return null;

  let hours = parseInt(match[1], 10);
  const minutes = parseInt(match[2], 10);
  const seconds = match[3] ? parseInt(match[3], 10) : 0;
  const period = match[4]?.toUpperCase();

  if (period) {
    if (period === "PM" && hours < 12) hours += 12;
    if (period === "AM" && hours === 12) hours = 0;
  }

  return hours * 3600 + minutes * 60 + seconds;
}

export function parseTimeToMinutes(timeStr?: string): number | null {
  const sec = parseTimeToSeconds(timeStr);
  return sec !== null ? Math.floor(sec / 60) : null;
}

/**
 * Formats a duration in total seconds into a natural, human-friendly string.
 *
 * Rules:
 * - < 1 min: show seconds only ("40 sec")
 * - < 1 hr: show minutes only ("1 min", "8 min", "59 min")
 * - ≥ 1 hr: show hours + minutes, omitting zero-value minutes ("1 hr", "1 hr 15 min", "6 hr", "6 hr 30 min", "12 hr")
 * - Omit zero-value units.
 */
export function formatHumanDurationFromSeconds(diffSec: number): string {
  if (diffSec <= 0) return "0 min";

  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  // Case 1: Duration < 1 minute (e.g. "40 sec")
  if (hours === 0 && mins === 0) {
    return `${secs} sec`;
  }

  // Case 2: Duration < 1 hour (e.g. "1 min", "8 min", "59 min")
  if (hours === 0) {
    return `${mins} min`;
  }

  // Case 3: Duration ≥ 1 hour
  // If minutes is 0, omit minutes (e.g. "1 hr", "6 hr", "12 hr")
  if (mins === 0) {
    return `${hours} hr`;
  }

  // If minutes > 0 (e.g. "1 hr 15 min", "6 hr 30 min")
  return `${hours} hr ${mins} min`;
}

export function calculateWorkedDurationString(
  startStr?: string,
  endStr?: string,
  breakMin: number = 0
): string {
  if (!startStr) return "0 min";
  const startSec = parseTimeToSeconds(startStr);
  let endSec: number | null = null;

  if (endStr) {
    endSec = parseTimeToSeconds(endStr);
  } else {
    const now = new Date();
    endSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();
  }

  if (startSec === null || endSec === null) return "0 min";

  let diffSec = endSec - startSec - breakMin * 60;
  if (diffSec < 0) {
    diffSec += 24 * 3600;
  }

  return formatHumanDurationFromSeconds(diffSec);
}

export function calculateBreakDurationString(breakStartStr?: string): string {
  if (!breakStartStr) return "00h 00m 00s";
  const startSec = parseTimeToSeconds(breakStartStr);
  if (startSec === null) return "00h 00m 00s";

  const now = new Date();
  const currentSec = now.getHours() * 3600 + now.getMinutes() * 60 + now.getSeconds();

  let diffSec = currentSec - startSec;
  if (diffSec < 0) {
    diffSec += 24 * 3600;
  }

  const hours = Math.floor(diffSec / 3600);
  const mins = Math.floor((diffSec % 3600) / 60);
  const secs = diffSec % 60;

  return `${String(hours).padStart(2, "0")}h ${String(mins).padStart(2, "0")}m ${String(secs).padStart(2, "0")}s`;
}
