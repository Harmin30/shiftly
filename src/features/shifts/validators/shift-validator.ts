import type { PersonalShift } from "@/lib/store/types";
import { parseTimeToMinutes, doesShiftOverlap } from "@/features/shifts/utils/shift-time-utils";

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

/**
 * Validates shift form input:
 * 1. Required field checks.
 * 2. Past time validation for today's date (start time must be in the future).
 * 3. Centralized overlap detection against existing active/upcoming shifts.
 */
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

  // Past time validation for today's date when scheduling new shifts
  if (data.date && startMin !== null && !currentShiftId) {
    const todayObj = new Date();
    const yyyy = todayObj.getFullYear();
    const mm = String(todayObj.getMonth() + 1).padStart(2, "0");
    const dd = String(todayObj.getDate()).padStart(2, "0");
    const todayIso = `${yyyy}-${mm}-${dd}`;

    if (data.date === todayIso) {
      const currentMin = todayObj.getHours() * 60 + todayObj.getMinutes();
      if (startMin <= currentMin) {
        errors.scheduledStart = "This shift has already started. Please choose a future start time.";
      }
    } else if (data.date < todayIso) {
      errors.date = "Cannot schedule a shift for a past date.";
    }
  }

  // Centralized overlap detection against active and upcoming shifts
  if (startMin !== null && endMin !== null) {
    const candidateShift: Partial<PersonalShift> = {
      id: currentShiftId,
      date: data.date,
      hospital: data.hospital,
      department: data.department,
      shiftType: data.shiftType,
      scheduledStart: data.scheduledStart,
      scheduledEnd: data.scheduledEnd,
      status: "upcoming",
    };

    const overlappingShift = existingShifts.find((existing) =>
      doesShiftOverlap(existing, candidateShift)
    );

    if (overlappingShift) {
      const nameLabel =
        overlappingShift.shiftName ||
        `${overlappingShift.shiftType.charAt(0).toUpperCase() + overlappingShift.shiftType.slice(1)} Shift`;
      const timeLabel = `${overlappingShift.scheduledStart} – ${overlappingShift.scheduledEnd}`;
      errors.form = `This shift overlaps with ${nameLabel} (${timeLabel}). Please choose another time.`;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
