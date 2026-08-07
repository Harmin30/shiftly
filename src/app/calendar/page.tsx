"use client";

import { useState, useMemo, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { AppShell } from "@/components/layout/app-shell";
import { useWorkJournalStore } from "@/lib/store";
import { formatDeterministicDateLabel } from "@/lib/utils";
import { ScheduleShiftDialog } from "@/features/shifts/components";
import type { PersonalShift, LeaveEntry, LeaveType } from "@/lib/store/types";
import type { ShiftFormData } from "@/features/shifts/validators/shift-validator";
import {
  CalendarHeader,
  AdaptiveCalendar,
  DaySummary,
  EmptyDayState,
  DeleteConfirmationSheet,
} from "@/features/calendar/components";
import { MyShiftsSummaryCard } from "@/features/activity/components";
import {
  findShiftsForDate,
  findLeaveForDate,
  formatDateKey,
} from "@/features/calendar/utils/calendar-utils";
import { sortShiftsByDisplayPriority } from "@/features/shifts/utils/shift-ordering";
import { useMounted } from "@/hooks/use-mounted";
import { LeaveDialog } from "@/features/leave/components";
import { useToast } from "@/components/ui/toast";
import { Button } from "@/components/ui/button";
import { Trash2, CheckSquare, Square, X, ChevronLeft, ChevronRight } from "lucide-react";

const ITEMS_PER_PAGE = 5;

function CalendarContent() {
  const mounted = useMounted();
  const searchParams = useSearchParams();
  const dateParam = searchParams.get("date");

  const { data, isHydrated, addShift, updateShift, deleteShift, addLeave, updateLeave, deleteLeave } = useWorkJournalStore();
  const { toast } = useToast();

  const isClientReady = mounted && isHydrated;

  const [currentDate, setCurrentDate] = useState<Date>(new Date());
  const [selectedDateString, setSelectedDateString] = useState<string>(
    formatDateKey(new Date())
  );

  // Adaptive Calendar Collapse state (true when date is selected & collapsed into Week Strip)
  const [isCollapsed, setIsCollapsed] = useState<boolean>(false);

  // Navigation direction for week strip and day content transitions
  const [weekDirection, setWeekDirection] = useState<-1 | 1>(1);
  const [monthDirection, setMonthDirection] = useState<-1 | 1>(1);

  // Clean Pagination state (5 shifts per page)
  const [currentPage, setCurrentPage] = useState<number>(1);

  // Multi-Select Select Mode state
  const [isEditMode, setIsEditMode] = useState<boolean>(false);
  const [selectedShiftIds, setSelectedShiftIds] = useState<Set<string>>(new Set());

  // Delete Confirmation Bottom Sheet state
  const [deleteTarget, setDeleteTarget] = useState<{ type: "single" | "bulk"; shiftId?: string } | null>(null);

  // Dialog & Form states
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

  // Handle incoming ?date= URL param
  const [prevDateParam, setPrevDateParam] = useState(dateParam);
  if (dateParam && dateParam !== prevDateParam) {
    setPrevDateParam(dateParam);
    const parsedDate = new Date(dateParam + "T00:00:00");
    if (!isNaN(parsedDate.getTime())) {
      setCurrentDate(parsedDate);
      setSelectedDateString(dateParam);
      setIsCollapsed(true);
    }
  }

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  // Obtain selected day's shifts and leave
  const dayShifts = useMemo(() => {
    const raw = findShiftsForDate(data.shifts, selectedDateString);
    return sortShiftsByDisplayPriority(raw);
  }, [data.shifts, selectedDateString]);

  const dayLeave = useMemo(() => {
    return findLeaveForDate(data.leaves, selectedDateString);
  }, [data.leaves, selectedDateString]);

  // Obtain previous day's shifts for "Duplicate Previous Day" CTA
  const previousDayShifts = useMemo(() => {
    const d = new Date(selectedDateString + "T00:00:00");
    if (isNaN(d.getTime())) return [];
    d.setDate(d.getDate() - 1);
    const prevStr = formatDateKey(d);
    return findShiftsForDate(data.shifts, prevStr);
  }, [data.shifts, selectedDateString]);

  // Pagination calculation
  const totalPages = Math.max(1, Math.ceil(dayShifts.length / ITEMS_PER_PAGE));
  const validPage = Math.min(currentPage, totalPages);

  const paginatedShifts = useMemo(() => {
    const start = (validPage - 1) * ITEMS_PER_PAGE;
    return dayShifts.slice(start, start + ITEMS_PER_PAGE);
  }, [dayShifts, validPage]);

  const startIndex = dayShifts.length > 0 ? (validPage - 1) * ITEMS_PER_PAGE + 1 : 0;
  const endIndex = Math.min(validPage * ITEMS_PER_PAGE, dayShifts.length);

  // Navigation handlers
  const handlePrevMonth = () => {
    setMonthDirection(-1);
    setCurrentDate(new Date(year, month - 1, 1));
  };

  const handleNextMonth = () => {
    setMonthDirection(1);
    setCurrentDate(new Date(year, month + 1, 1));
  };

  const handleToday = () => {
    const today = new Date();
    const currentMonthVal = year * 12 + month;
    const targetMonthVal = today.getFullYear() * 12 + today.getMonth();
    if (targetMonthVal !== currentMonthVal) {
      setMonthDirection(targetMonthVal > currentMonthVal ? 1 : -1);
    }
    setCurrentDate(today);
    setSelectedDateString(formatDateKey(today));
    setCurrentPage(1);
  };

  const handleSelectDay = (dateStr: string) => {
    // Infer direction from date comparison for smooth transitions
    const dir = dateStr > selectedDateString ? 1 : dateStr < selectedDateString ? -1 : 1;
    setWeekDirection(dir as -1 | 1);
    setSelectedDateString(dateStr);
    setCurrentPage(1); // Reset pagination for new date
    setSelectedShiftIds(new Set());
    setIsEditMode(false);

    const d = new Date(dateStr + "T00:00:00");
    if (!isNaN(d.getTime())) {
      setCurrentDate(d);
    }
  };

  // Step Day (+1 or -1) for Touch Drag / Swipe Gestures
  const handleStepDay = (direction: -1 | 1) => {
    setWeekDirection(direction);
    const d = new Date(selectedDateString + "T00:00:00");
    if (isNaN(d.getTime())) return;
    d.setDate(d.getDate() + direction);
    const nextStr = formatDateKey(d);
    handleSelectDay(nextStr);
  };

  // Step Week (+1 or -1) for Mobile Week Strip Touch Gestures
  const handleStepWeek = (direction: -1 | 1) => {
    setWeekDirection(direction);
    const d = new Date(selectedDateString + "T00:00:00");
    if (isNaN(d.getTime())) return;
    d.setDate(d.getDate() + direction * 7);
    const nextStr = formatDateKey(d);
    handleSelectDay(nextStr);
  };

  const handleOpenScheduleForDate = (dateStr: string) => {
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

  const handleDuplicatePreviousDay = () => {
    if (previousDayShifts.length === 0) return;
    const prevShift = previousDayShifts[0];

    setScheduleDefaultDate(selectedDateString);
    setDialogMode("create");
    setEditingShift({
      ...prevShift,
      id: "",
      date: selectedDateString,
      status: "upcoming",
    });
    setIsScheduleDialogOpen(true);
  };

  const handleEditShift = (shift: PersonalShift) => {
    setEditingShift(shift);
    setDialogMode("edit");
    setScheduleDefaultDate(shift.date);
    setIsScheduleDialogOpen(true);
  };

  const handleOpenMarkLeaveForDate = (dateStr: string) => {
    setLeaveDefaultDate(dateStr);
    setEditingLeave(undefined);
    setIsLeaveDialogOpen(true);
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;

    if (deleteTarget.type === "single" && deleteTarget.shiftId) {
      deleteShift(deleteTarget.shiftId);
      toast("Shift deleted");
    } else if (deleteTarget.type === "bulk") {
      const count = selectedShiftIds.size;
      selectedShiftIds.forEach((id) => deleteShift(id));
      toast(`${count} ${count === 1 ? "shift" : "shifts"} deleted`);
      setSelectedShiftIds(new Set());
      setIsEditMode(false);
    }
    setDeleteTarget(null);
  };

  const toggleSelectShift = (shiftId: string) => {
    setSelectedShiftIds((prev) => {
      const next = new Set(prev);
      if (next.has(shiftId)) {
        next.delete(shiftId);
      } else {
        next.add(shiftId);
      }
      return next;
    });
  };

  const handleSaveLeave = (leaveData: {
    date: string;
    leaveType: LeaveType;
    reason?: string;
    daysCount: number;
  }) => {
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
          onScheduleShift={() => handleOpenScheduleForDate(selectedDateString)}
          onToday={handleToday}
          isSelectedToday={selectedDateString === formatDateKey(new Date())}
        />

        {/* Adaptive Calendar Control (Transforms between Calendar Month ▼ and Collapsed Week Strip) */}
        <AdaptiveCalendar
          currentDate={currentDate}
          selectedDateString={selectedDateString}
          isCollapsed={isCollapsed}
          shifts={isClientReady ? data.shifts : []}
          leaves={isClientReady ? data.leaves : []}
          onSelectDay={handleSelectDay}
          onToggleCollapse={() => setIsCollapsed((prev) => !prev)}
          onStepWeek={handleStepWeek}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onToday={handleToday}
          weekDirection={weekDirection}
          monthDirection={monthDirection}
        />

        {/* Selected Day Content (Swipe left for next day, swipe right for previous day) */}
        <AnimatePresence mode="wait" custom={weekDirection}>
          <motion.div
            key={selectedDateString}
            initial={{ opacity: 0, x: weekDirection > 0 ? 24 : -24 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: weekDirection > 0 ? -24 : 24 }}
            transition={{ duration: 0.18, ease: [0.25, 0.1, 0.25, 1] }}
            onPanEnd={(_, info) => {
              if (info.offset.x < -60) handleStepDay(1); // Swipe left → next day
              else if (info.offset.x > 60) handleStepDay(-1); // Swipe right → prev day
            }}
            className="space-y-4 touch-pan-y"
          >
            {/* Day Header with Select Multi-Select Mode button */}
            <div className="flex items-center justify-between px-1">
              <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                Day Schedule
              </span>

              {dayShifts.length > 0 && (
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setIsEditMode((prev) => !prev);
                    setSelectedShiftIds(new Set());
                  }}
                  className="h-7 text-xs font-bold text-primary hover:bg-primary/10 gap-1 px-2.5 rounded-xl cursor-pointer"
                >
                  {isEditMode ? (
                    <>
                      <X className="h-3.5 w-3.5" />
                      <span>Done</span>
                    </>
                  ) : (
                    <>
                      <CheckSquare className="h-3.5 w-3.5" />
                      <span>Select</span>
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* 1. Day Summary Banner */}
            <DaySummary
              dateString={selectedDateString}
              shifts={dayShifts}
              leave={dayLeave}
            />

            {/* 2. Full-Page Paginated Shift List OR Enhanced Empty Day State */}
            {dayShifts.length > 0 ? (
              <div className="space-y-3">
                {paginatedShifts.map((shift) => {
                  const isChecked = selectedShiftIds.has(shift.id);

                  return (
                    <div key={shift.id} className="relative flex items-center gap-2">
                      {/* Multi-Select Checkbox in Select Mode */}
                      {isEditMode && (
                        <button
                          type="button"
                          onClick={() => toggleSelectShift(shift.id)}
                          className={`p-1.5 rounded-2xl transition-all cursor-pointer shrink-0 ${
                            isChecked
                              ? "text-primary bg-primary/10"
                              : "text-muted-foreground hover:text-foreground"
                          }`}
                          aria-label="Select shift"
                        >
                          {isChecked ? (
                            <CheckSquare className="h-5 w-5 text-primary" />
                          ) : (
                            <Square className="h-5 w-5" />
                          )}
                        </button>
                      )}

                      <div className="flex-1 min-w-0">
                        <MyShiftsSummaryCard
                          shift={shift}
                          onClick={(s) => {
                            if (isEditMode) {
                              toggleSelectShift(s.id);
                            }
                          }}
                          onEditShift={handleEditShift}
                          onDeleteShift={(s) => setDeleteTarget({ type: "single", shiftId: s.id })}
                        />
                      </div>
                    </div>
                  );
                })}

                {/* Clean Numbered Pagination Bar */}
                {totalPages > 1 && (
                  <div className="pt-4 flex flex-col items-center gap-2 border-t border-border/40">
                    <div className="flex items-center justify-center gap-2">
                      {/* Previous Page Button */}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={validPage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                        className="h-8 px-3 rounded-xl text-xs font-bold gap-1 cursor-pointer border-border/60"
                      >
                        <ChevronLeft className="h-4 w-4" />
                        <span>Prev</span>
                      </Button>

                      {/* Page Number Buttons */}
                      <div className="flex items-center gap-1">
                        {Array.from({ length: totalPages }, (_, i) => i + 1).map((pageNum) => (
                          <button
                            key={pageNum}
                            type="button"
                            onClick={() => setCurrentPage(pageNum)}
                            className={`h-8 w-8 rounded-xl font-mono text-xs font-bold transition-all cursor-pointer ${
                              pageNum === validPage
                                ? "bg-primary text-primary-foreground shadow-xs"
                                : "bg-muted/40 text-muted-foreground hover:bg-muted hover:text-foreground"
                            }`}
                          >
                            {pageNum}
                          </button>
                        ))}
                      </div>

                      {/* Next Page Button */}
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={validPage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                        className="h-8 px-3 rounded-xl text-xs font-bold gap-1 cursor-pointer border-border/60"
                      >
                        <span>Next</span>
                        <ChevronRight className="h-4 w-4" />
                      </Button>
                    </div>

                    <span className="text-[11px] font-mono font-semibold text-muted-foreground">
                      Showing {startIndex}–{endIndex} of {dayShifts.length} shifts
                    </span>
                  </div>
                )}
              </div>
            ) : (
              <EmptyDayState
                onScheduleShift={() => handleOpenScheduleForDate(selectedDateString)}
                onMarkLeave={() => handleOpenMarkLeaveForDate(selectedDateString)}
                onDuplicatePreviousDay={handleDuplicatePreviousDay}
                hasPreviousDayShifts={previousDayShifts.length > 0}
              />
            )}
          </motion.div>
        </AnimatePresence>

        {/* Multi-Select Floating Bulk Action Bar */}
        {isEditMode && selectedShiftIds.size > 0 && (
          <div className="sticky bottom-20 z-30 p-3 rounded-2xl bg-card/95 backdrop-blur-md border border-border shadow-xl flex items-center justify-between gap-3 animate-in slide-in-from-bottom-2">
            <span className="text-xs font-bold text-foreground pl-2 font-mono">
              {selectedShiftIds.size} {selectedShiftIds.size === 1 ? "shift" : "shifts"} selected
            </span>

            <Button
              type="button"
              onClick={() => setDeleteTarget({ type: "bulk" })}
              className="h-9 px-4 rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white text-xs gap-1.5 cursor-pointer shadow-sm"
            >
              <Trash2 className="h-4 w-4" />
              <span>Delete Selected</span>
            </Button>
          </div>
        )}

        {/* Modern Delete Confirmation Bottom Sheet */}
        <DeleteConfirmationSheet
          isOpen={Boolean(deleteTarget)}
          onClose={() => setDeleteTarget(null)}
          onConfirmDelete={handleConfirmDelete}
          itemCount={deleteTarget?.type === "bulk" ? selectedShiftIds.size : 1}
        />

        {/* Leave Dialog */}
        <LeaveDialog
          isOpen={isLeaveDialogOpen}
          onClose={() => setIsLeaveDialogOpen(false)}
          defaultDate={leaveDefaultDate}
          initialLeave={editingLeave}
          onSave={handleSaveLeave}
        />

        {/* Schedule / Edit Shift Dialog */}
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
