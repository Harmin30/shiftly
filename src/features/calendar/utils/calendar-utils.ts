import type { PersonalShift, LeaveEntry } from "@/lib/store/types";
import { parseShiftStartMs } from "@/lib/store";

export interface CalendarDay {
  date: Date;
  dateString: string; // YYYY-MM-DD
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

export function formatDateKey(date: Date): string {
  const yyyy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yyyy}-${mm}-${dd}`;
}

export function getCalendarGrid(year: number, month: number): CalendarDay[] {
  const todayStr = formatDateKey(new Date());
  const firstDayOfMonth = new Date(year, month, 1);
  const lastDayOfMonth = new Date(year, month + 1, 0);

  // Monday-based starting offset (0 = Mon, 6 = Sun)
  let startDayOfWeek = firstDayOfMonth.getDay() - 1;
  if (startDayOfWeek === -1) startDayOfWeek = 6;

  const days: CalendarDay[] = [];

  // Padded days from previous month
  const prevMonthLastDay = new Date(year, month, 0).getDate();
  for (let i = startDayOfWeek - 1; i >= 0; i--) {
    const prevDate = new Date(year, month - 1, prevMonthLastDay - i);
    const dateString = formatDateKey(prevDate);
    days.push({
      date: prevDate,
      dateString,
      dayNumber: prevDate.getDate(),
      isCurrentMonth: false,
      isToday: dateString === todayStr,
    });
  }

  // Days of current month
  const totalDays = lastDayOfMonth.getDate();
  for (let d = 1; d <= totalDays; d++) {
    const currDate = new Date(year, month, d);
    const dateString = formatDateKey(currDate);
    days.push({
      date: currDate,
      dateString,
      dayNumber: d,
      isCurrentMonth: true,
      isToday: dateString === todayStr,
    });
  }

  // Padded days from next month to complete 35 or 42 grid cells
  const remainingCells = (7 - (days.length % 7)) % 7;
  for (let i = 1; i <= remainingCells; i++) {
    const nextDate = new Date(year, month + 1, i);
    const dateString = formatDateKey(nextDate);
    days.push({
      date: nextDate,
      dateString,
      dayNumber: i,
      isCurrentMonth: false,
      isToday: dateString === todayStr,
    });
  }

  return days;
}

export function findShiftForDate(shifts: PersonalShift[], dateString: string): PersonalShift | undefined {
  return shifts.find((shift) => shift.date === dateString);
}

export function findShiftsForDate(shifts: PersonalShift[], dateString: string): PersonalShift[] {
  return shifts
    .filter((shift) => shift.date === dateString)
    .sort((a, b) => parseShiftStartMs(a) - parseShiftStartMs(b));
}

export function findLeaveForDate(leaves: LeaveEntry[], dateString: string): LeaveEntry | undefined {
  return leaves.find((leave) => {
    return dateString >= leave.startDate && dateString <= leave.endDate;
  });
}
