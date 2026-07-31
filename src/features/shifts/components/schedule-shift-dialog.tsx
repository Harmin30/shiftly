"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { Portal } from "@/components/ui/portal";
import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { Input } from "@/components/ui/input";
import type { PersonalShift, ShiftType, DepartmentItem } from "@/lib/store/types";
import { DepartmentSelector } from "@/components/ui/department-selector";
import { formatDeterministicDateIso } from "@/lib/utils";
import { validateShiftForm, type ShiftFormData } from "../validators/shift-validator";
import { X, Calendar, Building2, Clock, CheckCircle2, UserCheck, Sparkles } from "lucide-react";
import { WheelTimePicker } from "@/components/ui/wheel-time-picker";

export interface ScheduleShiftDialogProps {
  isOpen: boolean;
  onClose: () => void;
  onSchedule: (shift: ShiftFormData) => void;
  onUpdate?: (shiftId: string, updatedShift: Partial<PersonalShift>) => void;
  existingShifts?: PersonalShift[];
  defaultHospital?: string;
  defaultDepartment?: string;
  departments?: DepartmentItem[];
  defaultDate?: string;
  mode?: "create" | "edit";
  initialShift?: PersonalShift;
}

const SHIFT_TYPES: { value: ShiftType; label: string }[] = [
  { value: "morning", label: "Morning" },
  { value: "evening", label: "Evening" },
  { value: "night", label: "Night" },
  { value: "on_call", label: "On Call" },
  { value: "opd", label: "OPD" },
  { value: "custom", label: "Custom" },
];

export function convert12to24(time12?: string): string {
  if (!time12) return "08:00";
  const match = time12.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return "08:00";
  let hours = parseInt(match[1], 10);
  const minutes = match[2];
  const period = match[3].toUpperCase();
  if (period === "PM" && hours < 12) hours += 12;
  if (period === "AM" && hours === 12) hours = 0;
  return `${String(hours).padStart(2, "0")}:${minutes}`;
}

export function convert24to12(time24: string): string {
  if (!time24) return "08:00 AM";
  const [hStr, mStr] = time24.split(":");
  let hours = parseInt(hStr, 10);
  if (isNaN(hours)) return "08:00 AM";
  const minutes = mStr || "00";
  const period = hours >= 12 ? "PM" : "AM";
  hours = hours % 12;
  if (hours === 0) hours = 12;
  return `${String(hours).padStart(2, "0")}:${minutes} ${period}`;
}

function calculateShiftDuration(start24: string, end24: string): string {
  const [sh, sm] = start24.split(":").map(Number);
  const [eh, em] = end24.split(":").map(Number);
  if (isNaN(sh) || isNaN(sm) || isNaN(eh) || isNaN(em)) return "";

  const startMins = sh * 60 + sm;
  let endMins = eh * 60 + em;

  if (endMins <= startMins) {
    endMins += 24 * 60; // Overnight shift
  }

  const diffMins = endMins - startMins;
  const hours = Math.floor(diffMins / 60);
  const mins = diffMins % 60;

  if (mins === 0) {
    return `${hours} hour${hours === 1 ? "" : "s"}`;
  }
  return `${hours}h ${mins}m`;
}

function suggestShiftType(start24: string): ShiftType {
  const [h] = start24.split(":").map(Number);
  if (isNaN(h)) return "morning";
  if (h >= 5 && h < 12) return "morning";
  if (h >= 12 && h < 18) return "evening";
  return "night";
}

export function ScheduleShiftDialog({
  isOpen,
  onClose,
  onSchedule,
  onUpdate,
  existingShifts = [],
  defaultHospital = "",
  defaultDepartment = "",
  departments = [],
  defaultDate,
  mode = "create",
  initialShift,
}: ScheduleShiftDialogProps) {
  const isEditMode = mode === "edit" && Boolean(initialShift);

  const primaryDept =
    departments.find((d) => d.isPrimary)?.name ||
    departments[0]?.name ||
    defaultDepartment ||
    "";

  const [date, setDate] = useState<string>(
    initialShift?.date || defaultDate || formatDeterministicDateIso(new Date())
  );
  const [hospital, setHospital] = useState<string>(
    initialShift?.hospital || defaultHospital
  );
  const [department, setDepartment] = useState<string>(
    initialShift?.department || primaryDept
  );
  const [shiftType, setShiftType] = useState<ShiftType>(
    initialShift?.shiftType || "morning"
  );
  const [scheduledStart, setScheduledStart] = useState<string>(
    initialShift?.scheduledStart || "08:00 AM"
  );
  const [scheduledEnd, setScheduledEnd] = useState<string>(
    initialShift?.scheduledEnd || "08:00 PM"
  );

  const [errors, setErrors] = useState<{ [key: string]: string }>({});
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Sync state when dialog opens or initialShift changes
  const [prevSync, setPrevSync] = useState({ isOpen, initialShift, defaultDate, defaultHospital, primaryDept });
  if (
    isOpen &&
    (prevSync.isOpen !== isOpen ||
      prevSync.initialShift !== initialShift ||
      prevSync.defaultDate !== defaultDate ||
      prevSync.defaultHospital !== defaultHospital ||
      prevSync.primaryDept !== primaryDept)
  ) {
    setPrevSync({ isOpen, initialShift, defaultDate, defaultHospital, primaryDept });
    if (initialShift) {
      setDate(initialShift.date);
      setHospital(initialShift.hospital || defaultHospital);
      setDepartment(initialShift.department || primaryDept);
      setShiftType(initialShift.shiftType || "morning");
      setScheduledStart(initialShift.scheduledStart || "08:00 AM");
      setScheduledEnd(initialShift.scheduledEnd || "08:00 PM");
    } else {
      setDate(defaultDate || formatDeterministicDateIso(new Date()));
      setHospital(defaultHospital);
      setDepartment(primaryDept);
      setShiftType("morning");
      setScheduledStart("08:00 AM");
      setScheduledEnd("08:00 PM");
    }
    setErrors({});
    setToastMessage(null);
  }

  if (!isOpen) return null;

  const isProfileIncomplete = !defaultHospital?.trim() && !hospital?.trim();
  const start24 = convert12to24(scheduledStart);
  const end24 = convert12to24(scheduledEnd);
  const liveDuration = calculateShiftDuration(start24, end24);

  const handleStartChange = (newStart12: string) => {
    setScheduledStart(newStart12);
    // Auto-suggest shift type if creating
    if (!isEditMode) {
      const suggested = suggestShiftType(convert12to24(newStart12));
      setShiftType(suggested);
    }
  };

  const handleEndChange = (newEnd12: string) => {
    setScheduledEnd(newEnd12);
  };

  const handleSubmit = () => {
    // Duplicate shift check (skip if editing same shift ID)
    const isDuplicate = existingShifts.some(
      (s) => s.date === date && s.id !== initialShift?.id
    );
    if (isDuplicate) {
      setErrors({ form: "One scheduled shift per day." });
      return;
    }

    const formData: ShiftFormData = {
      date,
      hospital: hospital || defaultHospital,
      department: department || defaultDepartment,
      shiftType,
      scheduledStart,
      scheduledEnd,
    };

    const result = validateShiftForm(formData, existingShifts, initialShift?.id);

    if (!result.isValid) {
      setErrors(result.errors);
      return;
    }

    setErrors({});

    if (isEditMode && initialShift && onUpdate) {
      onUpdate(initialShift.id, {
        date,
        hospital: formData.hospital,
        department: formData.department,
        shiftType: formData.shiftType,
        shiftName: `${formData.shiftType.charAt(0).toUpperCase() + formData.shiftType.slice(1)} Shift`,
        scheduledStart: formData.scheduledStart,
        scheduledEnd: formData.scheduledEnd,
      });
      setToastMessage("Shift updated successfully");
    } else {
      onSchedule(formData);
      setToastMessage("Shift scheduled successfully");
    }

    setTimeout(() => {
      setToastMessage(null);
      onClose();
    }, 1000);
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Heading variant="h4" className="text-lg font-bold text-foreground">
              {isEditMode ? "Edit Shift" : "Schedule Shift"}
            </Heading>
            <Text variant="caption" muted className="text-xs">
              {isEditMode ? "Update your planned shift timings and details." : "Select date and work details for your schedule."}
            </Text>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Global Error Banner */}
        {errors.form && (
          <div className="p-3 rounded-xl bg-rose-500/10 border border-rose-500/20 text-xs font-semibold text-rose-600 dark:text-rose-400">
            {errors.form}
          </div>
        )}

        {/* Profile Incomplete Banner */}
        {isProfileIncomplete && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 text-xs space-y-2">
            <p className="font-semibold text-amber-800 dark:text-amber-300">
              Complete your profile before scheduling your first shift.
            </p>
            <Link
              href="/profile"
              onClick={onClose}
              className="inline-flex items-center gap-1 font-bold text-primary underline cursor-pointer"
            >
              <UserCheck className="h-3.5 w-3.5 text-primary" />
              <span>Go to Profile</span>
            </Link>
          </div>
        )}

        {/* Toast Notification Banner */}
        {toastMessage && (
          <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-xs font-bold text-emerald-600 dark:text-emerald-400 flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Compact Form */}
        <div className="space-y-3 pt-1">
          {/* Shift Date */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              <span>Shift Date</span>
            </label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="min-h-[44px] rounded-xl text-sm"
            />
            {errors.date && <p className="text-[11px] font-semibold text-rose-500">{errors.date}</p>}
          </div>

          {/* Hospital */}
          <div className="space-y-1">
            <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
              <Building2 className="h-3.5 w-3.5 text-primary" />
              <span>Hospital / Clinic</span>
            </label>
            <Input
              type="text"
              value={hospital}
              onChange={(e) => setHospital(e.target.value)}
              placeholder="e.g. City General Hospital"
              className="min-h-[44px] rounded-xl text-sm"
            />
            {errors.hospital && <p className="text-[11px] font-semibold text-rose-500">{errors.hospital}</p>}
          </div>

          {/* Department Selector */}
          <DepartmentSelector
            departments={departments}
            value={department}
            onChange={setDepartment}
            error={errors.department}
          />

          {/* Shift Type Chips */}
          <div className="space-y-1.5 pt-1">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-muted-foreground block">
                Shift Type
              </label>
              <span className="text-[10px] text-muted-foreground italic flex items-center gap-0.5">
                <Sparkles className="h-3 w-3 text-primary" /> Auto-suggested
              </span>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {SHIFT_TYPES.map((t) => (
                <button
                  key={t.value}
                  type="button"
                  onClick={() => setShiftType(t.value)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                    shiftType === t.value
                      ? "border-primary bg-primary text-primary-foreground shadow-xs"
                      : "border-border/60 bg-muted/30 text-muted-foreground hover:bg-accent"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          </div>

          {/* Wheel Time Pickers + Live Duration Preview */}
          <div className="space-y-2 pt-1">
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  <span>Start Time</span>
                </label>
                <WheelTimePicker
                  value={scheduledStart}
                  onChange={handleStartChange}
                  label="Start Time"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-muted-foreground flex items-center gap-1">
                  <Clock className="h-3.5 w-3.5 text-primary" />
                  <span>End Time</span>
                </label>
                <WheelTimePicker
                  value={scheduledEnd}
                  onChange={handleEndChange}
                  label="End Time"
                />
              </div>
            </div>

            {/* Live Duration Preview Badge */}
            {liveDuration && (
              <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-muted/40 border border-border/40 text-xs">
                <span className="font-semibold text-muted-foreground">Calculated Duration:</span>
                <span className="font-mono font-extrabold text-foreground">{liveDuration}</span>
              </div>
            )}
          </div>
        </div>

        {/* Modal Action Buttons */}
        <div className="flex items-center justify-end gap-3 pt-3 border-t border-border/40">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="h-11 min-h-[44px] px-5 rounded-2xl font-semibold border-border cursor-pointer text-sm"
          >
            Cancel
          </Button>

          <Button
            type="button"
            onClick={handleSubmit}
            disabled={departments.length === 0}
            className="h-11 min-h-[44px] px-6 rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] cursor-pointer text-sm disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isEditMode ? "Save Changes" : "Schedule Shift"}
          </Button>
        </div>
      </div>
    </div>
    </Portal>
  );
}
