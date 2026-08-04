import type { PersonalShift } from "@/lib/store/types";
import { parseTimestampMs, formatExactWorkedDuration } from "@/features/shifts/utils/shift-time-utils";
import { ShiftTimingEngine } from "@/features/shifts/utils/shift-timing-engine";

export type TimeRange = "week" | "month" | "custom";

export interface AnalyticsPeriod {
  start: string; // ISO date "YYYY-MM-DD"
  end: string;   // ISO date "YYYY-MM-DD"
  label?: string; // e.g. "July 2026"
}

export interface DayBarData {
  dayLabel: string; // "Mon", "Tue"
  dateIso: string;  // "2026-07-27"
  hours: number;
  shiftCount: number;
}

export interface DepartmentMonthStat {
  department: string;
  minutes: number;
  formattedTime: string;
  percentage: number;
}

export interface MonthlyStats {
  monthLabel: string;
  totalShifts: number;
  workingDays: number;
  totalWorkedMinutes: number;
  totalWorkedTime: string;
  overtimeHours: number;
  avgShiftTime: string;
  longestShiftTime: string;
  longestShiftDate?: string;
}

export interface ShiftAnalytics {
  shiftId: string;
  workedMinutes: number;
  workedTimeFormatted: string;
  overtimeMinutes: number;
  departmentBreakdown: Record<string, number>;
  firstDepartment: string;
  lastDepartment: string;
  segmentCount: number;
  start: string;
  end: string;
  timingsDisplay: string;
}

export interface PeriodAnalytics {
  periodLabel: string;
  totalWorkedMinutes: number;
  totalWorkedTimeFormatted: string;
  completedShifts: number;
  workingDays: number;
  avgShiftMinutes: number;
  avgShiftTimeFormatted: string;
  longestShiftMinutes: number;
  longestShiftTimeFormatted: string;
  longestShiftDate?: string;
  overtimeHours: number;

  weeklyChartDays: DayBarData[];
  departmentBreakdown: DepartmentMonthStat[];
  historyShifts: PersonalShift[];
  shiftAnalyticsMap: Map<string, ShiftAnalytics>;
}

import { formatHumanDurationFromSeconds } from "@/features/home/utils/time-utils";

/**
 * Formats total minutes into natural duration string ("6 hr", "6 hr 30 min", "45 min")
 */
export function formatMinutesToString(totalMins: number): string {
  if (totalMins <= 0) return "0 min";
  return formatHumanDurationFromSeconds(totalMins * 60);
}

/**
 * 1️⃣ Single Shift Analytics Engine
 * Enforces strict Source of Truth:
 * 1. If segments exist & non-empty -> sum(segment durations)
 * 2. Else if actualStart & actualEnd exist -> actualEnd - actualStart - breakMinutes
 * 3. Else -> scheduledEnd - scheduledStart - breakMinutes
 * NEVER uses expectedDuration for analytics.
 */
export function computeShiftAnalytics(shift: PersonalShift): ShiftAnalytics {
  const departmentBreakdown: Record<string, number> = {};
  let totalWorkedMinutes = 0;
  let firstDepartment = shift.department || "General";
  let lastDepartment = shift.department || "General";
  let segmentCount = 0;

  // 1️⃣ Segments exist & non-empty (Highest quality data)
  if (shift.segments && shift.segments.length > 0) {
    segmentCount = shift.segments.length;
    firstDepartment = shift.segments[0].department;
    lastDepartment = shift.segments[shift.segments.length - 1].department;

    shift.segments.forEach((seg) => {
      const startMs = new Date(seg.startTime).getTime();
      const endMs = seg.endTime ? new Date(seg.endTime).getTime() : Date.now();
      if (!isNaN(startMs) && !isNaN(endMs) && endMs > startMs) {
        const segMins = Math.round((endMs - startMs) / (60 * 1000));
        departmentBreakdown[seg.department] = (departmentBreakdown[seg.department] || 0) + segMins;
        totalWorkedMinutes += segMins;
      }
    });

    totalWorkedMinutes = Math.max(0, totalWorkedMinutes - (shift.breakMinutes || 0));
  }
  // 2️⃣ Actual / Scheduled Fallback using Canonical Shift Duration Engine
  else {
    totalWorkedMinutes = Math.round(ShiftTimingEngine.getWorkedDurationSeconds(shift) / 60);
    departmentBreakdown[firstDepartment] = totalWorkedMinutes;
  }

  const overtimeMinutes = totalWorkedMinutes > 480 ? totalWorkedMinutes - 480 : 0;
  const timingsDisplay = shift.actualStart && shift.actualEnd
    ? `${shift.actualStart} → ${shift.actualEnd}`
    : `${shift.scheduledStart} → ${shift.scheduledEnd}`;

  return {
    shiftId: shift.id,
    workedMinutes: totalWorkedMinutes,
    workedTimeFormatted: formatMinutesToString(totalWorkedMinutes),
    overtimeMinutes,
    departmentBreakdown,
    firstDepartment,
    lastDepartment,
    segmentCount,
    start: shift.actualStart || shift.scheduledStart,
    end: shift.actualEnd || shift.scheduledEnd,
    timingsDisplay,
  };
}

/**
 * 2️⃣ Unified Analytics Engine
 * Generates an immutable PeriodAnalytics object for any given date range (month, week, custom)
 */
export function buildAnalytics(options: {
  shifts: PersonalShift[];
  period: AnalyticsPeriod;
  selectedDayIso?: string;
}): PeriodAnalytics {
  const { shifts, period, selectedDayIso } = options;

  const shiftAnalyticsMap = new Map<string, ShiftAnalytics>();
  
  // Filter valid completed or active shifts belonging to the period range
  const validShifts = shifts.filter((s) => {
    if (s.status !== "completed" && s.status !== "active") return false;
    return s.date >= period.start && s.date <= period.end;
  });

  // Compute shift-level analytics for every shift in memory
  shifts.forEach((s) => {
    shiftAnalyticsMap.set(s.id, computeShiftAnalytics(s));
  });

  let totalWorkedMinutes = 0;
  let overtimeMinutes = 0;
  let longestShiftMinutes = 0;
  let longestShiftDateStr = "";
  const uniqueWorkingDates = new Set<string>();
  const departmentMinutesMap: Record<string, number> = {};

  validShifts.forEach((s) => {
    const analytics = shiftAnalyticsMap.get(s.id)!;
    totalWorkedMinutes += analytics.workedMinutes;
    overtimeMinutes += analytics.overtimeMinutes;
    uniqueWorkingDates.add(s.date);

    if (analytics.workedMinutes > longestShiftMinutes) {
      longestShiftMinutes = analytics.workedMinutes;
      const dObj = new Date(s.date + "T00:00:00");
      longestShiftDateStr = isNaN(dObj.getTime())
        ? s.date
        : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(dObj);
    }

    Object.entries(analytics.departmentBreakdown).forEach(([dept, mins]) => {
      departmentMinutesMap[dept] = (departmentMinutesMap[dept] || 0) + mins;
    });
  });

  const completedShifts = validShifts.length;
  const avgShiftMinutes = completedShifts > 0 ? Math.round(totalWorkedMinutes / completedShifts) : 0;
  const overtimeHours = Math.round((overtimeMinutes / 60) * 10) / 10;

  // Build Department Breakdown
  const departmentBreakdown: DepartmentMonthStat[] = Object.entries(departmentMinutesMap)
    .map(([department, minutes]) => ({
      department,
      minutes,
      formattedTime: formatMinutesToString(minutes),
      percentage: totalWorkedMinutes > 0 ? Math.round((minutes / totalWorkedMinutes) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);

  // Build Weekly Bar Chart
  const baseDate = selectedDayIso ? new Date(selectedDayIso + "T00:00:00") : new Date(period.start + "T00:00:00");
  const dayOfWeek = baseDate.getDay() === 0 ? 7 : baseDate.getDay();
  const monday = new Date(baseDate);
  monday.setDate(baseDate.getDate() - dayOfWeek + 1);

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const weeklyChartDays: DayBarData[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateIso = d.toISOString().split("T")[0];

    const dayShifts = validShifts.filter((s) => s.date === dateIso);
    const dayMins = dayShifts.reduce((acc, s) => {
      const sa = shiftAnalyticsMap.get(s.id);
      return acc + (sa ? sa.workedMinutes : 0);
    }, 0);

    weeklyChartDays.push({
      dayLabel: dayLabels[i],
      dateIso,
      hours: Math.round((dayMins / 60) * 10) / 10,
      shiftCount: dayShifts.length,
    });
  }

  return {
    periodLabel: period.label || `${period.start} to ${period.end}`,
    totalWorkedMinutes,
    totalWorkedTimeFormatted: formatMinutesToString(totalWorkedMinutes),
    completedShifts,
    workingDays: uniqueWorkingDates.size,
    avgShiftMinutes,
    avgShiftTimeFormatted: formatMinutesToString(avgShiftMinutes),
    longestShiftMinutes,
    longestShiftTimeFormatted: formatMinutesToString(longestShiftMinutes),
    longestShiftDate: longestShiftDateStr,
    overtimeHours,
    weeklyChartDays,
    departmentBreakdown,
    historyShifts: validShifts,
    shiftAnalyticsMap,
  };
}

/**
 * Helper to build week period bounds for buildAnalytics
 */
export function buildWeekPeriod(referenceDate: Date = new Date()): AnalyticsPeriod {
  const d = new Date(referenceDate);
  const day = d.getDay() === 0 ? 7 : d.getDay();
  const monday = new Date(d);
  monday.setDate(d.getDate() - day + 1);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);

  const startIso = monday.toISOString().split("T")[0];
  const endIso = sunday.toISOString().split("T")[0];

  const startLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(monday);
  const endLabel = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(sunday);

  return {
    start: startIso,
    end: endIso,
    label: `${startLabel} – ${endLabel}`,
  };
}

/**
 * Helper to build custom date range period bounds for buildAnalytics
 */
export function buildCustomPeriod(startDateIso: string, endDateIso: string): AnalyticsPeriod {
  const startObj = new Date(startDateIso + "T00:00:00");
  const endObj = new Date(endDateIso + "T00:00:00");

  const startLabel = isNaN(startObj.getTime())
    ? startDateIso
    : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(startObj);
  const endLabel = isNaN(endObj.getTime())
    ? endDateIso
    : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(endObj);

  return {
    start: startDateIso,
    end: endDateIso,
    label: `${startLabel} – ${endLabel}`,
  };
}

/**
 * Helper to build month period bounds for buildAnalytics
 */
export function buildMonthPeriod(targetMonthDate: Date): AnalyticsPeriod {
  const year = targetMonthDate.getFullYear();
  const month = targetMonthDate.getMonth();
  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);

  const monthName = targetMonthDate.toLocaleString("default", { month: "long" });
  const label = `${monthName} ${year}`;

  return {
    start: firstDay.toISOString().split("T")[0],
    end: lastDay.toISOString().split("T")[0],
    label,
  };
}

export interface DepartmentTimelineItem {
  id: string;
  department: string;
  startTime: string;
  endTime?: string;
  durationMinutes: number;
  formattedDuration: string;
  isCurrent: boolean;
}

export function getDepartmentTimeline(shift: PersonalShift): DepartmentTimelineItem[] {
  if (!shift.segments || shift.segments.length === 0) {
    const sa = computeShiftAnalytics(shift);
    return [
      {
        id: "default-segment",
        department: shift.department || "General",
        startTime: shift.actualStart || shift.scheduledStart || "08:00 AM",
        endTime: shift.status === "active" ? "Now" : shift.actualEnd || shift.scheduledEnd || undefined,
        durationMinutes: sa.workedMinutes,
        formattedDuration: sa.workedTimeFormatted,
        isCurrent: shift.status === "active",
      },
    ];
  }

  const formatIsoToTime12 = (isoStr?: string, fallback = "Now"): string => {
    if (!isoStr) return fallback;
    const d = new Date(isoStr);
    if (isNaN(d.getTime())) return isoStr;
    return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
  };

  return shift.segments.map((seg, idx) => {
    const isLast = idx === shift.segments!.length - 1;
    const isCurrent = isLast && shift.status === "active";
    const startMs = parseTimestampMs(seg.startTime, shift.date) || new Date(seg.startTime).getTime();
    const endMs = seg.endTime
      ? (parseTimestampMs(seg.endTime, shift.date) || new Date(seg.endTime).getTime())
      : (shift.actualEnd ? (parseTimestampMs(shift.actualEnd, shift.date) || Date.now()) : Date.now());

    const diffSec = Math.max(0, Math.floor((endMs - startMs) / 1000));

    return {
      id: seg.id,
      department: seg.department,
      startTime: formatIsoToTime12(seg.startTime, shift.actualStart || "Started"),
      endTime: isCurrent ? "Now" : formatIsoToTime12(seg.endTime, shift.actualEnd || "Ended"),
      durationSeconds: diffSec,
      durationMinutes: Math.round(diffSec / 60),
      formattedDuration: formatExactWorkedDuration(diffSec),
      isCurrent,
    };
  });
}

/**
 * Filters shifts by selected period, search term, shift type, and day filter
 */
export function filterShifts(
  shifts: PersonalShift[],
  targetPeriodOrMonth: Date | AnalyticsPeriod,
  searchTerm: string,
  typeFilter: string,
  selectedDayIso?: string
): PersonalShift[] {
  const period = targetPeriodOrMonth instanceof Date
    ? buildMonthPeriod(targetPeriodOrMonth)
    : targetPeriodOrMonth;

  return shifts.filter((s) => {
    // Must belong to selected period
    if (s.date < period.start || s.date > period.end) return false;

    // Status filter: completed or active
    if (s.status !== "completed" && s.status !== "active") return false;

    // Selected Day Filter from interactive chart
    if (selectedDayIso && s.date !== selectedDayIso) return false;

    // Shift Type Filter
    if (typeFilter !== "all" && s.shiftType !== typeFilter) return false;

    // Search term filter (Hospital, Department, Shift Type, Notes, Date)
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase().trim();
      const matchHospital = s.hospital?.toLowerCase().includes(q);
      const matchDept = s.department?.toLowerCase().includes(q);
      const matchType = s.shiftType?.toLowerCase().includes(q);
      const matchName = s.shiftName?.toLowerCase().includes(q);
      const matchNotes = s.notes?.toLowerCase().includes(q);
      const matchDate = s.date?.toLowerCase().includes(q);
      if (!matchHospital && !matchDept && !matchType && !matchName && !matchNotes && !matchDate) {
        return false;
      }
    }

    return true;
  });
}
