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

/**
 * Validates shift form input:
 * 1. Required field checks.
 * 2. Past time validation for today's date (start time must be in the future).
 * 3. Overlap detection against existing shifts on the same date.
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

  // Detect time overlap with existing shifts on the same date
  if (startMin !== null && endMin !== null) {
    let candidateEndMins = endMin;
    if (candidateEndMins <= startMin) {
      candidateEndMins += 24 * 60; // Overnight shift
    }

    const overlappingShift = existingShifts.find((s) => {
      if (s.date !== data.date) return false;
      if (s.id === currentShiftId) return false;
      if (s.status === "cancelled") return false;

      const sStartMin = parseTimeToMinutes(s.scheduledStart);
      let sEndMin = parseTimeToMinutes(s.scheduledEnd);
      if (sStartMin === null || sEndMin === null) return false;

      if (sEndMin <= sStartMin) {
        sEndMin += 24 * 60; // Overnight shift
      }

      // Check range overlap: [startA, endA) intersects [startB, endB)
      return startMin < sEndMin && candidateEndMins > sStartMin;
    });

    if (overlappingShift) {
      errors.form = `This shift overlaps with an existing shift (${overlappingShift.scheduledStart} – ${overlappingShift.scheduledEnd}). Please choose a different time or edit the existing shift.`;
    }
  }

  return {
    isValid: Object.keys(errors).length === 0,
    errors,
  };
}
