import type { PersonalShift } from "@/lib/store/types";
import { parseTimeToMinutes } from "@/features/home/utils/time-utils";

export interface ShiftFormData {
  date: string;
  hospital: string;
  department: string;
  shiftType: PersonalShift["shiftType"];
  scheduledStart: string;
  scheduledEnd: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: { [key in keyof ShiftFormData]?: string } & { form?: string };
}

export function validateShiftForm(
  data: ShiftFormData,
  existingShifts: PersonalShift[] = [],
  currentShiftId?: string
): ValidationResult {
  const errors: { [key in keyof ShiftFormData]?: string } & { form?: string } = {};

  if (!data.date.trim()) {
    errors.date = "Please select a date.";
  }

  if (!data.hospital.trim()) {
    errors.hospital = "Hospital name is required.";
  }

  if (!data.department.trim()) {
    errors.department = "Department is required.";
  }

  if (!data.scheduledStart.trim()) {
    errors.scheduledStart = "Start time is required.";
  }

  if (!data.scheduledEnd.trim()) {
    errors.scheduledEnd = "End time is required.";
  }

  const startMin = parseTimeToMinutes(data.scheduledStart);
  const endMin = parseTimeToMinutes(data.scheduledEnd);

  if (startMin !== null && endMin !== null && startMin === endMin) {
    errors.scheduledEnd = "End time cannot be equal to start time.";
  }

  // Prevent duplicate shifts on the same day (excluding self when editing)
  const isDuplicate = existingShifts.some(
    (s) => s.date === data.date && s.id !== currentShiftId
  );

  if (isDuplicate) {
    errors.form = "One scheduled shift per day.";
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
