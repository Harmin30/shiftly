import type { PersonalShift } from "@/lib/store/types";

export type TimeRange = "week" | "month";

export interface DayBarData {
  dayLabel: string; // "Mon", "Tue"
  dateIso: string; // "2026-07-27"
  hours: number;
  shiftCount: number;
}

export interface SummaryMetric {
  workedMinutes: number;
  shiftCount: number;
  formattedTime: string;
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

/**
 * Calculates total worked minutes for a shift (actual or scheduled)
 */
export function calculateShiftWorkedMinutes(shift: PersonalShift): number {
  if (shift.actualStart && shift.actualEnd) {
    const [sh, sm] = shift.actualStart.split(":").map(Number);
    const [eh, em] = shift.actualEnd.split(":").map(Number);
    if (!isNaN(sh) && !isNaN(sm) && !isNaN(eh) && !isNaN(em)) {
      const startMins = sh * 60 + sm;
      let endMins = eh * 60 + em;
      if (endMins <= startMins) endMins += 24 * 60;
      const diff = endMins - startMins - (shift.breakMinutes || 0);
      return Math.max(0, diff);
    }
  }

  // Fallback to scheduled if actual not complete
  if (shift.scheduledStart && shift.scheduledEnd) {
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
    return Math.max(0, eMins - sMins - (shift.breakMinutes || 0));
  }

  return 480; // 8 hours default
}

/**
 * Calculates worked minutes broken down by department for a shift.
 * If the shift has segments (DepartmentSegment[]), duration is calculated per segment.
 * Otherwise, the entire worked duration is assigned to shift.department.
 */
export function calculateDepartmentWorkedMinutesMap(shift: PersonalShift): Record<string, number> {
  const totalMins = calculateShiftWorkedMinutes(shift);
  if (!shift.segments || shift.segments.length === 0) {
    return { [shift.department || "General"]: totalMins };
  }

  const result: Record<string, number> = {};
  const segments = shift.segments;
  let allocatedMins = 0;

  for (let i = 0; i < segments.length; i++) {
    const seg = segments[i];
    const startMs = new Date(seg.startTime).getTime();
    const endMs = seg.endTime ? new Date(seg.endTime).getTime() : Date.now();

    if (!isNaN(startMs) && !isNaN(endMs) && endMs > startMs) {
      const segMins = Math.round((endMs - startMs) / (60 * 1000));
      result[seg.department] = (result[seg.department] || 0) + segMins;
      allocatedMins += segMins;
    }
  }

  if (allocatedMins === 0) {
    return { [shift.department || "General"]: totalMins };
  }

  return result;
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

export interface DepartmentSummaryItem {
  department: string;
  minutes: number;
  formattedHours: string;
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

export function getDepartmentSummary(shift: PersonalShift): DepartmentSummaryItem[] {
  const map = calculateDepartmentWorkedMinutesMap(shift);
  return Object.entries(map).map(([department, minutes]) => {
    const hours = Math.round(minutes / 60);
    const formattedHours = hours > 0 ? `${hours}h` : `${minutes}m`;
    return { department, minutes, formattedHours };
  });
}

export function getDepartmentPills(shift: PersonalShift): Array<{ department: string; hoursLabel: string }> {
  return getDepartmentSummary(shift).map((item) => ({
    department: item.department,
    hoursLabel: item.formattedHours,
  }));
}

export function getDepartmentTimeline(shift: PersonalShift): DepartmentTimelineItem[] {
  if (!shift.segments || shift.segments.length === 0) {
    const totalMins = calculateShiftWorkedMinutes(shift);
    return [
      {
        id: "default-segment",
        department: shift.department || "General",
        startTime: shift.actualStart || shift.scheduledStart || "08:00 AM",
        endTime: shift.status === "active" ? "Now" : shift.actualEnd || shift.scheduledEnd || undefined,
        durationMinutes: totalMins,
        formattedDuration: formatMinutesToString(totalMins),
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

export interface DepartmentMonthStat {
  department: string;
  minutes: number;
  formattedTime: string;
  percentage: number;
}

/**
 * Aggregates worked minutes per department for all completed/active shifts in the target month.
 */
export function calculateMonthDepartmentHoursMap(
  shifts: PersonalShift[],
  targetMonthDate: Date
): DepartmentMonthStat[] {
  const monthPrefix = targetMonthDate.toISOString().substring(0, 7);
  const monthShifts = shifts.filter(
    (s) => s.date.startsWith(monthPrefix) && (s.status === "completed" || s.status === "active")
  );

  const deptMap: Record<string, number> = {};
  let totalMonthMins = 0;

  monthShifts.forEach((s) => {
    const shiftDepts = calculateDepartmentWorkedMinutesMap(s);
    Object.entries(shiftDepts).forEach(([dept, mins]) => {
      deptMap[dept] = (deptMap[dept] || 0) + mins;
      totalMonthMins += mins;
    });
  });

  return Object.entries(deptMap)
    .map(([department, minutes]) => ({
      department,
      minutes,
      formattedTime: formatMinutesToString(minutes),
      percentage: totalMonthMins > 0 ? Math.round((minutes / totalMonthMins) * 100) : 0,
    }))
    .sort((a, b) => b.minutes - a.minutes);
}

/**
 * Calculates summary metrics for Today, This Week, and Selected Month
 */
export function calculateSummaryMetrics(shifts: PersonalShift[], targetMonthDate: Date): {
  today: SummaryMetric;
  week: SummaryMetric;
  month: SummaryMetric;
  totalCompleted: number;
} {
  const completedShifts = shifts.filter((s) => s.status === "completed" || s.status === "active");
  const todayIso = new Date().toISOString().split("T")[0];

  // Current week bounds (Monday -> Sunday)
  const now = new Date();
  const dayOfWeek = now.getDay() === 0 ? 7 : now.getDay();
  const monday = new Date(now);
  monday.setDate(now.getDate() - dayOfWeek + 1);
  monday.setHours(0, 0, 0, 0);

  const sunday = new Date(monday);
  sunday.setDate(monday.getDate() + 6);
  sunday.setHours(23, 59, 59, 999);

  const mondayIso = monday.toISOString().split("T")[0];
  const sundayIso = sunday.toISOString().split("T")[0];
  const monthPrefix = targetMonthDate.toISOString().substring(0, 7);

  let todayMins = 0, todayCount = 0;
  let weekMins = 0, weekCount = 0;
  let monthMins = 0, monthCount = 0;

  completedShifts.forEach((s) => {
    const mins = calculateShiftWorkedMinutes(s);

    if (s.date === todayIso) {
      todayMins += mins;
      todayCount += 1;
    }

    if (s.date >= mondayIso && s.date <= sundayIso) {
      weekMins += mins;
      weekCount += 1;
    }

    if (s.date.startsWith(monthPrefix)) {
      monthMins += mins;
      monthCount += 1;
    }
  });

  return {
    today: {
      workedMinutes: todayMins,
      shiftCount: todayCount,
      formattedTime: formatMinutesToString(todayMins),
    },
    week: {
      workedMinutes: weekMins,
      shiftCount: weekCount,
      formattedTime: formatMinutesToString(weekMins),
    },
    month: {
      workedMinutes: monthMins,
      shiftCount: monthCount,
      formattedTime: formatMinutesToString(monthMins),
    },
    totalCompleted: completedShifts.length,
  };
}

/**
 * Calculates Mon-Sun bar chart data for selected month or selected day's week
 */
export function calculateWeeklyChartData(
  shifts: PersonalShift[],
  targetMonthDate: Date,
  selectedDayIso?: string
): DayBarData[] {
  const validShifts = shifts.filter((s) => s.status === "completed" || s.status === "active");
  const baseDate = selectedDayIso ? new Date(selectedDayIso + "T00:00:00") : targetMonthDate;

  const dayOfWeek = baseDate.getDay() === 0 ? 7 : baseDate.getDay();
  const monday = new Date(baseDate);
  monday.setDate(baseDate.getDate() - dayOfWeek + 1);

  const dayLabels = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
  const result: DayBarData[] = [];

  for (let i = 0; i < 7; i++) {
    const d = new Date(monday);
    d.setDate(monday.getDate() + i);
    const dateIso = d.toISOString().split("T")[0];

    const dayShifts = validShifts.filter((s) => s.date === dateIso);
    const totalMins = dayShifts.reduce((acc, s) => acc + calculateShiftWorkedMinutes(s), 0);
    const hours = Math.round((totalMins / 60) * 10) / 10;

    result.push({
      dayLabel: dayLabels[i],
      dateIso,
      hours,
      shiftCount: dayShifts.length,
    });
  }

  return result;
}

/**
 * Calculates monthly statistics: Shifts, Working Days, Hours, Overtime, Average, Longest (with date tag)
 */
export function calculateMonthlyStats(shifts: PersonalShift[], targetMonthDate: Date): MonthlyStats {
  const validShifts = shifts.filter((s) => s.status === "completed" || s.status === "active");
  const monthName = targetMonthDate.toLocaleString("default", { month: "long" });
  const year = targetMonthDate.getFullYear();
  const monthLabel = `${monthName} ${year}`;

  const monthPrefix = targetMonthDate.toISOString().substring(0, 7);
  const monthShifts = validShifts.filter((s) => s.date.startsWith(monthPrefix));

  if (monthShifts.length === 0) {
    return {
      monthLabel,
      totalShifts: 0,
      workingDays: 0,
      totalWorkedMinutes: 0,
      totalWorkedTime: "0h 00m",
      overtimeHours: 0,
      avgShiftTime: "0h 00m",
      longestShiftTime: "0h 00m",
    };
  }

  // Working Days = Unique calendar dates with shifts
  const uniqueWorkingDates = new Set(monthShifts.map((s) => s.date));

  let totalMins = 0;
  let overtimeMins = 0;
  let maxMins = 0;
  let longestShiftDateStr = "";

  monthShifts.forEach((s) => {
    const mins = calculateShiftWorkedMinutes(s);
    totalMins += mins;
    if (mins > maxMins) {
      maxMins = mins;
      const dObj = new Date(s.date + "T00:00:00");
      longestShiftDateStr = isNaN(dObj.getTime())
        ? s.date
        : new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short" }).format(dObj);
    }

    // Overtime: hours beyond 8h (480 mins) per shift
    if (mins > 480) {
      overtimeMins += mins - 480;
    }
  });

  const avgMins = Math.round(totalMins / monthShifts.length);
  const overtimeHours = Math.round((overtimeMins / 60) * 10) / 10;

  return {
    monthLabel,
    totalShifts: monthShifts.length,
    workingDays: uniqueWorkingDates.size,
    totalWorkedMinutes: totalMins,
    totalWorkedTime: formatMinutesToString(totalMins),
    overtimeHours,
    avgShiftTime: formatMinutesToString(avgMins),
    longestShiftTime: formatMinutesToString(maxMins),
    longestShiftDate: longestShiftDateStr,
  };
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
  const monthPrefix = targetMonthDate.toISOString().substring(0, 7);

  return shifts.filter((s) => {
    // Must belong to selected month
    if (!s.date.startsWith(monthPrefix)) return false;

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
