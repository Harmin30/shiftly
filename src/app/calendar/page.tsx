"use client";

import { useState, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { useWorkJournalStore } from "@/lib/store";
import { formatDeterministicDateLabel, formatDeterministicDateIso } from "@/lib/utils";
import { ScheduleShiftDialog } from "@/features/shifts/components";
import type { PersonalShift } from "@/lib/store/types";
import type { ShiftFormData } from "@/features/shifts/validators/shift-validator";
import {
  CalendarHeader,
  MonthNavigation,
  MonthSummary,
  MonthGrid,
  ShiftDetailSheet,
} from "@/features/calendar/components";
import {
  getCalendarGrid,
  findShiftForDate,
  findShiftsForDate,
  findLeaveForDate,
  formatDateKey,
  type CalendarDay,
} from "@/features/calendar/utils/calendar-utils";

import { LeaveDialog } from "@/features/leave/components";
import type { LeaveEntry, LeaveType } from "@/lib/store/types";
import { useToast } from "@/components/ui/toast";

function CalendarContent() {
  const searchParams = useSearchParams();
  const dateParam = searchParams.get("date");

  const { data, addShift, updateShift, deleteShift, addLeave, updateLeave, deleteLeave } = useWorkJournalStore();
  const { toast } = useToast();
  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDateString, setSelectedDateString] = useState<string>(
    formatDateKey(new Date())
  );
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState<boolean>(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState<boolean>(false);
  const [scheduleDefaultDate, setScheduleDefaultDate] = useState<string | undefined>(undefined);
  const [dialogMode, setDialogMode] = useState<"create" | "edit">("create");
  const [editingShift, setEditingShift] = useState<PersonalShift | undefined>(undefined);

  // Leave Dialog & Conflict states
  const [isLeaveDialogOpen, setIsLeaveDialogOpen] = useState<boolean>(false);
  const [leaveDefaultDate, setLeaveDefaultDate] = useState<string | undefined>(undefined);
  const [editingLeave, setEditingLeave] = useState<LeaveEntry | undefined>(undefined);

  const [conflictModal, setConflictModal] = useState<{
    type: "replace_shift_with_leave" | "replace_leave_with_shift";
    dateStr: string;
    pendingLeaveData?: { date: string; leaveType: LeaveType; reason?: string; daysCount: number };
  } | null>(null);

  const [prevDateParam, setPrevDateParam] = useState(dateParam);
  if (dateParam && dateParam !== prevDateParam) {
    setPrevDateParam(dateParam);
    const parsedDate = new Date(dateParam + "T00:00:00");
    if (!isNaN(parsedDate.getTime())) {
      setCurrentDate(parsedDate);
      setSelectedDateString(dateParam);
      setIsDetailSheetOpen(true);
    }
  }

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const calendarDays = getCalendarGrid(year, month);

  const selectedShifts = findShiftsForDate(data.shifts, selectedDateString);
  const selectedShift = selectedShifts[0] || findShiftForDate(data.shifts, selectedDateString);
  const selectedLeave = findLeaveForDate(data.leaves, selectedDateString);


  const handlePrevMonth = () => {
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    setCurrentDate(today);
    setSelectedDateString(formatDateKey(today));
  };

  const handleSelectDay = (day: CalendarDay) => {
    setSelectedDateString(day.dateString);
    setIsDetailSheetOpen(true);
  };

  const handleOpenScheduleForDate = (dateStr: string) => {
    // Check conflict: existing leave on this date
    const existingLeave = findLeaveForDate(data.leaves, dateStr);
    if (existingLeave) {
      setConflictModal({
        type: "replace_leave_with_shift",
        dateStr,
      });
      return;
    }

    setScheduleDefaultDate(dateStr);
    setDialogMode("create");
    setEditingShift(undefined);
    setIsScheduleDialogOpen(true);
  };

  const handleOpenMarkLeaveForDate = (dateStr: string) => {
    setLeaveDefaultDate(dateStr);
    setEditingLeave(undefined);
    setIsLeaveDialogOpen(true);
  };

  const handleEditShift = (shift: PersonalShift) => {
    setEditingShift(shift);
    setDialogMode("edit");
    setIsDetailSheetOpen(false);
    setIsScheduleDialogOpen(true);
  };

  const handleDeleteShift = (shiftId: string) => {
    deleteShift(shiftId);
    toast("Shift deleted");
    setIsDetailSheetOpen(false);
  };

  const handleEditLeave = (leave: LeaveEntry) => {
    setEditingLeave(leave);
    setIsDetailSheetOpen(false);
    setIsLeaveDialogOpen(true);
  };

  const handleDeleteLeave = (leaveId: string) => {
    deleteLeave(leaveId);
    toast("Leave removed");
    setIsDetailSheetOpen(false);
  };

  const handleSaveLeave = (leaveData: {
    date: string;
    leaveType: LeaveType;
    reason?: string;
    daysCount: number;
  }) => {
    // Check conflict: existing shifts on this date
    const existingShiftsForDate = findShiftsForDate(data.shifts, leaveData.date);
    if (existingShiftsForDate.length > 0 && !editingLeave) {
      setConflictModal({
        type: "replace_shift_with_leave",
        dateStr: leaveData.date,
        pendingLeaveData: leaveData,
      });
      setIsLeaveDialogOpen(false);
      return;
    }

    if (editingLeave) {
      updateLeave(editingLeave.id, {
        startDate: leaveData.date,
        endDate: leaveData.date,
        date: leaveData.date,
        leaveType: leaveData.leaveType,
        reason: leaveData.reason,
        daysCount: leaveData.daysCount,
      });
      toast("Leave updated");
    } else {
      addLeave({
        startDate: leaveData.date,
        endDate: leaveData.date,
        date: leaveData.date,
        leaveType: leaveData.leaveType,
        reason: leaveData.reason,
        daysCount: leaveData.daysCount,
        status: "approved",
      });
      toast("Leave marked");
    }
    setIsLeaveDialogOpen(false);
  };

  const handleConfirmConflictReplace = () => {
    if (!conflictModal) return;

    if (conflictModal.type === "replace_leave_with_shift") {
      const existingLeave = findLeaveForDate(data.leaves, conflictModal.dateStr);
      if (existingLeave) {
        deleteLeave(existingLeave.id);
      }
      setScheduleDefaultDate(conflictModal.dateStr);
      setDialogMode("create");
      setEditingShift(undefined);
      setIsScheduleDialogOpen(true);
      toast("Leave replaced with Shift");
    } else if (conflictModal.type === "replace_shift_with_leave" && conflictModal.pendingLeaveData) {
      const existingShiftsForDate = findShiftsForDate(data.shifts, conflictModal.dateStr);
      existingShiftsForDate.forEach((s) => deleteShift(s.id));

      const leaveData = conflictModal.pendingLeaveData;
      addLeave({
        startDate: leaveData.date,
        endDate: leaveData.date,
        date: leaveData.date,
        leaveType: leaveData.leaveType,
        reason: leaveData.reason,
        daysCount: leaveData.daysCount,
        status: "approved",
      });
      toast("Shift replaced with Leave");
    }

    setConflictModal(null);
  };

  const handleScheduleSubmit = (formData: ShiftFormData) => {
    const dateObj = new Date(formData.date);
    const dateLabel = isNaN(dateObj.getTime())
      ? formData.date
      : formatDeterministicDateLabel(dateObj);

    addShift({
      date: formData.date,
      dateLabel,
      hospital: formData.hospital,
      department: formData.department,
      shiftType: formData.shiftType,
      shiftName: `${formData.shiftType.charAt(0).toUpperCase() + formData.shiftType.slice(1)} Shift`,
      scheduledStart: formData.scheduledStart,
      scheduledEnd: formData.scheduledEnd,
      status: "upcoming",
    });

    toast("Shift scheduled");
    setIsScheduleDialogOpen(false);
  };

  const handleUpdateSubmit = (shiftId: string, updatedFields: Partial<PersonalShift>) => {
    updateShift(shiftId, updatedFields);
    toast("Shift updated");
    setIsScheduleDialogOpen(false);
  };

  return (
    <AppShell>
      <div className="max-w-md md:max-w-3xl lg:max-w-5xl mx-auto space-y-4 pb-24 pt-2 transition-all">
        {/* Top Header */}
        <CalendarHeader
          onScheduleShift={() => handleOpenScheduleForDate(formatDeterministicDateIso(new Date()))}
        />

        {/* Month Navigation Control Bar */}
        <MonthNavigation
          currentDate={currentDate}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onToday={handleToday}
        />

        {/* Compact Monthly Summary Counter */}
        <MonthSummary
          year={year}
          month={month}
          shifts={data.shifts}
          leaves={data.leaves}
        />

        {/* 7-Column Monthly Calendar Grid */}
        <MonthGrid
          days={calendarDays}
          shifts={data.shifts}
          leaves={data.leaves}
          selectedDateString={selectedDateString}
          onSelectDay={handleSelectDay}
        />

        {/* Date Details Bottom Sheet */}
        <ShiftDetailSheet
          isOpen={isDetailSheetOpen}
          onClose={() => setIsDetailSheetOpen(false)}
          dateString={selectedDateString}
          shifts={selectedShifts}
          shift={selectedShift}
          leave={selectedLeave}

          doctorName={data.preferences?.userName}
          onScheduleForDate={handleOpenScheduleForDate}
          onEditShift={handleEditShift}
          onDeleteShift={handleDeleteShift}
          onMarkLeaveForDate={handleOpenMarkLeaveForDate}
          onEditLeave={handleEditLeave}
          onDeleteLeave={handleDeleteLeave}
        />

        {/* Leave Dialog */}
        <LeaveDialog
          isOpen={isLeaveDialogOpen}
          onClose={() => setIsLeaveDialogOpen(false)}
          defaultDate={leaveDefaultDate}
          initialLeave={editingLeave}
          onSave={handleSaveLeave}
        />

        {/* Future Shift Scheduling / Editing Dialog Modal */}
        <ScheduleShiftDialog
          isOpen={isScheduleDialogOpen}
          onClose={() => setIsScheduleDialogOpen(false)}
          onSchedule={handleScheduleSubmit}
          onUpdate={handleUpdateSubmit}
          existingShifts={data.shifts}
          defaultHospital={data.preferences?.preferredHospital}
          defaultDepartment={data.preferences?.departments?.find((d) => d.isPrimary)?.name || data.preferences?.departments?.[0]?.name}
          departments={data.preferences?.departments || []}
          defaultDate={scheduleDefaultDate}
          mode={dialogMode}
          initialShift={editingShift}
        />

        {/* Conflict Confirmation Modal */}
        {conflictModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in-0">
            <div className="w-full max-w-xs bg-card rounded-3xl border border-border p-5 space-y-4 shadow-2xl text-center animate-in zoom-in-95">
              <div className="space-y-1">
                <h4 className="text-base font-bold text-foreground">
                  {conflictModal.type === "replace_shift_with_leave"
                    ? "Replace Shift with Leave?"
                    : "Replace Leave with Shift?"}
                </h4>
                <p className="text-xs text-muted-foreground">
                  {conflictModal.type === "replace_shift_with_leave"
                    ? "A shift is already scheduled for this date. Would you like to replace it with Leave?"
                    : "This date is marked as Leave. Would you like to replace Leave with a Shift?"}
                </p>
              </div>
              <div className="grid grid-cols-2 gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setConflictModal(null)}
                  className="py-2.5 px-3 rounded-xl border border-border text-xs font-semibold text-foreground hover:bg-muted cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleConfirmConflictReplace}
                  className="py-2.5 px-3 rounded-xl bg-primary text-primary-foreground text-xs font-bold shadow-xs hover:bg-primary/90 cursor-pointer"
                >
                  Replace
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </AppShell>
  );
}

export default function CalendarPage() {
  return (
    <Suspense>
      <CalendarContent />
    </Suspense>
  );
}
