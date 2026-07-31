import type { PersonalShift } from "@/lib/store/types";

export type TimeRange = "week" | "month";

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

/**
 * Formats total minutes into "8h 12m" or "0h 00m"
 */
export function formatMinutesToString(totalMins: number): string {
  if (totalMins <= 0) return "0h 00m";
  const hours = Math.floor(totalMins / 60);
  const mins = totalMins % 60;
  return `${hours}h ${String(mins).padStart(2, "0")}m`;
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
  // 2️⃣ Actual Start & End
  else if (shift.actualStart && shift.actualEnd) {
    const [sh, sm] = shift.actualStart.split(":").map(Number);
    const [eh, em] = shift.actualEnd.split(":").map(Number);
    if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
      const startMins = sh * 60 + sm;
      let endMins = eh * 60 + em;
      if (endMins <= startMins) endMins += 24 * 60;
      totalWorkedMinutes = Math.max(0, endMins - startMins - (shift.breakMinutes || 0));
    }
    departmentBreakdown[firstDepartment] = totalWorkedMinutes;
  }
  // 3️⃣ Scheduled Start & End
  else if (shift.scheduledStart && shift.scheduledEnd) {
    const parseTime12ToMins = (t12: string) => {
      const match = t12.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
      if (!match) return 480;
      let h = parseInt(match[1], 10);
      const m = parseInt(match[2], 10);
      const p = match[3].toUpperCase();
      if (p === "PM" && h < 12) h += 12;
      if (p === "AM" && h === 12) h = 0;
      return h * 60 + m;
    };
    const sMins = parseTime12ToMins(shift.scheduledStart);
    let eMins = parseTime12ToMins(shift.scheduledEnd);
    if (eMins <= sMins) eMins += 24 * 60;
    totalWorkedMinutes = Math.max(0, eMins - sMins - (shift.breakMinutes || 0));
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
    const startMs = new Date(seg.startTime).getTime();
    const endMs = seg.endTime ? new Date(seg.endTime).getTime() : Date.now();
    const mins = Math.max(0, Math.round((endMs - startMs) / (60 * 1000)));

    return {
      id: seg.id,
      department: seg.department,
      startTime: formatIsoToTime12(seg.startTime, shift.actualStart || "Started"),
      endTime: isCurrent ? "Now" : formatIsoToTime12(seg.endTime, shift.actualEnd || "Ended"),
      durationMinutes: mins,
      formattedDuration: formatMinutesToString(mins),
      isCurrent,
    };
  });
}

/**
 * Filters shifts by selected month, search term, shift type, and day filter
 */
export function filterShifts(
  shifts: PersonalShift[],
  targetMonthDate: Date,
  searchTerm: string,
  typeFilter: string,
  selectedDayIso?: string
): PersonalShift[] {
  const period = buildMonthPeriod(targetMonthDate);

  return shifts.filter((s) => {
    // Must belong to selected month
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
