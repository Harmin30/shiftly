export type ShiftType = "morning" | "evening" | "night" | "on_call" | "opd" | "ward_round" | "custom";
export type ShiftStatus = "upcoming" | "active" | "completed" | "missed" | "cancelled";
export type ShiftMood = "great" | "normal" | "exhausting";
export type LeaveType = "vacation" | "sick" | "conference" | "training" | "personal";

export interface ShiftTemplate {
  id: string;
  name: string;
  hospital: string;
  department: string;
  shiftType: ShiftType;
  defaultStart: string;
  defaultEnd: string;
}

export interface PersonalShift {
  id: string;
  date: string;
  hospital: string;
  department: string;
  shiftType: ShiftType;
  shiftName?: string;
  scheduledStart: string;
  scheduledEnd: string;
  actualStart?: string;
  actualEnd?: string;
  expectedEnd?: string;
  workedHours?: number;
  overtimeMinutes?: number;
  mood?: ShiftMood;
  notes?: string;
  status: ShiftStatus;
}

export interface WeeklyTimelineDay {
  dayName: string;
  dateStr: string;
  hoursLabel?: string;
  status: "completed" | "night" | "off" | "leave" | "today" | "scheduled";
  iconName?: string;
}
