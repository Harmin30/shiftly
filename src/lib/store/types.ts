export type ShiftType = "morning" | "evening" | "night" | "on_call" | "opd" | "ward_round" | "custom";
export type ShiftStatus = "upcoming" | "active" | "on_break" | "completed" | "missed" | "cancelled";
export type ShiftMood = "great" | "good" | "normal" | "tough" | "exhausting";
export type LeaveType = "full" | "half" | "vacation" | "sick" | "conference" | "training" | "personal";

export interface DepartmentSegment {
  id: string;
  department: string;
  startTime: string;
  endTime?: string;
}

export interface PersonalShift {
  id: string;
  userId?: string; // Reserved for future authentication
  date: string; // ISO date string "YYYY-MM-DD"
  dateLabel: string; // e.g. "31 July 2026"
  hospital: string;
  department: string;
  shiftType: ShiftType;
  shiftName?: string;
  scheduledStart: string; // "08:00 AM" or "08:00"
  scheduledEnd: string; // "08:00 PM" or "20:00"
  actualStart?: string;
  actualEnd?: string;
  expectedEnd?: string;
  expectedDurationHours?: number;
  segments?: DepartmentSegment[];
  reminderScheduledTime?: string;
  lastReminderAt?: string;
  lastReminderResponse?: "confirmed" | "transferred";
  breakMinutes?: number;
  mood?: ShiftMood;
  notes?: string;
  status: ShiftStatus;
}

export interface LeaveEntry {
  id: string;
  userId?: string;
  startDate: string;
  endDate: string;
  date?: string;
  leaveType: LeaveType;
  reason?: string;
  notes?: string;
  daysCount: number;
  status: "approved" | "pending";
  createdAt?: string;
}

export interface ShiftTemplate {
  id: string;
  name: string;
  hospital: string;
  department: string;
  shiftType: ShiftType;
  defaultStart: string;
  defaultEnd: string;
}

export interface DepartmentItem {
  id: string;
  name: string;
  isPrimary: boolean;
}

export interface UserPreferences {
  userName: string;
  userEmail: string;
  role: string;
  preferredHospital: string;
  hospitals: string[];
  departments: DepartmentItem[];
  primaryDepartmentId?: string;
}

export function normalizeDepartments(depts?: (DepartmentItem | string)[]): DepartmentItem[] {
  if (!depts || depts.length === 0) {
    return [{ id: "dept-1", name: "Emergency Medicine", isPrimary: true }];
  }
  const items: DepartmentItem[] = depts.map((d, index) => {
    if (typeof d === "string") {
      return {
        id: `dept-${index + 1}`,
        name: d,
        isPrimary: index === 0,
      };
    }
    return { ...d };
  });

  const hasPrimary = items.some((item) => item.isPrimary);
  if (!hasPrimary && items.length > 0) {
    items[0] = { ...items[0], isPrimary: true };
  }
  return items;
}

export interface WorkJournalData {
  schemaVersion?: number;
  shifts: PersonalShift[];
  activeShiftId?: string;
  leaves: LeaveEntry[];
  templates: ShiftTemplate[];
  preferences: UserPreferences;
}

