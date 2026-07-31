"use client";

import { useState } from "react";
import type { PersonalShift, LeaveEntry, ShiftMood } from "@/lib/store/types";
import { Building2, Stethoscope, CalendarX2, Plus, X, Smile, Meh, Frown, FileText, MoreVertical, Edit3, Trash2, Palmtree } from "lucide-react";
import { StatusBadge, type StatusBadgeProps, formatDoctorTitle } from "@/features/home/components";
import { calculateWorkedDurationString } from "@/features/home/utils/time-utils";
import { getDepartmentTimeline } from "@/features/activity/utils/activity-utils";
import { Button } from "@/components/ui/button";

export interface ShiftDetailSheetProps {
  isOpen: boolean;
  onClose: () => void;
  dateString: string;
  shift?: PersonalShift;
  leave?: LeaveEntry;
  doctorName?: string;
  onScheduleForDate: (dateString: string) => void;
  onEditShift?: (shift: PersonalShift) => void;
  onDeleteShift?: (shiftId: string) => void;
  onMarkLeaveForDate?: (dateString: string) => void;
  onEditLeave?: (leave: LeaveEntry) => void;
  onDeleteLeave?: (leaveId: string) => void;
}

function getMoodIcon(mood?: ShiftMood) {
  switch (mood) {
    case "great":
    case "good":
      return <Smile className="h-4 w-4 text-emerald-500" />;
    case "normal":
      return <Meh className="h-4 w-4 text-amber-500" />;
    case "tough":
    case "exhausting":
      return <Frown className="h-4 w-4 text-rose-500" />;
    default:
      return null;
  }
}

function getMoodLabel(mood?: ShiftMood) {
  switch (mood) {
    case "great":
      return "Great Day";
    case "good":
      return "Good Day";
    case "normal":
      return "Normal Shift";
    case "tough":
      return "Tough Shift";
    case "exhausting":
      return "Exhausting Day";
    default:
      return "Logged";
  }
}

export function ShiftDetailSheet({
  isOpen,
  onClose,
  dateString,
  shift,
  leave,
  doctorName,
  onScheduleForDate,
  onEditShift,
  onDeleteShift,
  onMarkLeaveForDate,
  onEditLeave,
  onDeleteLeave,
}: ShiftDetailSheetProps) {
  const [isMenuOpen, setIsMenuOpen] = useState<boolean>(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState<boolean>(false);

  if (!isOpen) return null;

  const todayStr = new Date().toISOString().split("T")[0];
  const isFutureDate = dateString >= todayStr;

  const dateObj = new Date(dateString + "T00:00:00");
  const formattedDate = isNaN(dateObj.getTime())
    ? dateString
    : new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(dateObj);

  const workedDuration =
    shift?.actualStart ? calculateWorkedDurationString(shift.actualStart, shift.actualEnd, shift.breakMinutes || 0) : null;

  const isCompletedOrActive = shift && (shift.status === "completed" || shift.status === "active" || shift.status === "on_break");

  const timeline = shift ? getDepartmentTimeline(shift) : [];
  const hasMultipleSegments = timeline.length > 1;

  const handleConfirmDelete = () => {
    if (shift && onDeleteShift) {
      onDeleteShift(shift.id);
      setIsConfirmDeleteOpen(false);
      setIsMenuOpen(false);
      onClose();
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10 max-h-[85vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-0.5">
            <h3 className="text-xl font-black tracking-tight text-foreground">
              {formattedDate}
            </h3>
            {doctorName && (
              <p className="text-xs font-medium text-muted-foreground">
                {formatDoctorTitle(doctorName)}
              </p>
            )}
          </div>

          <div className="flex items-center gap-1">
            {/* Overflow Action Menu for Shift Management */}
            {shift && (
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsMenuOpen((prev) => !prev)}
                  aria-label="Manage Shift Options"
                  className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                >
                  <MoreVertical className="h-4 w-4" />
                </button>

                {/* Dropdown Menu */}
                {isMenuOpen && (
                  <div className="absolute right-0 top-10 z-10 w-44 bg-card rounded-2xl border border-border shadow-xl p-1 space-y-0.5 animate-in fade-in-0 zoom-in-95">
                    {onEditShift && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuOpen(false);
                          onEditShift(shift);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5 text-primary" />
                        <span>Edit Shift</span>
                      </button>
                    )}

                    {onDeleteShift && (
                      <button
                        type="button"
                        onClick={() => {
                          setIsMenuOpen(false);
                          setIsConfirmDeleteOpen(true);
                        }}
                        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>Delete Shift</span>
                      </button>
                    )}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Content Section */}
        {shift ? (
          <div className="space-y-5">
            {/* Shift Card */}
            <div className="p-4 rounded-2xl bg-muted/30 space-y-3">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-bold text-foreground">
                  {shift.shiftName || `${shift.department} Shift`}
                </h4>
                <StatusBadge status={(shift.status === "on_break" ? "on_break" : shift.status) as StatusBadgeProps["status"]} />
              </div>

              {/* Hospital & Department with Icons */}
              <div className="flex items-center gap-2 text-xs text-muted-foreground">
                <div className="flex items-center gap-1">
                  <Building2 className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="font-semibold text-foreground">{shift.hospital}</span>
                </div>
                <span>•</span>
                <div className="flex items-center gap-1">
                  <Stethoscope className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                  <span className="font-semibold text-foreground">{shift.department}</span>
                </div>
              </div>

              {/* Timing Section (Adaptive) */}
              {isCompletedOrActive ? (
                <div className="pt-3 border-t border-border/40 space-y-2">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <span className="text-xs font-medium text-muted-foreground block">Scheduled</span>
                      <span className="text-xs font-mono font-bold text-foreground block pt-0.5">
                        {shift.scheduledStart} – {shift.scheduledEnd}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs font-medium text-muted-foreground block">Actual</span>
                      <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400 block pt-0.5">
                        {shift.actualStart} – {shift.actualEnd || "Active"}
                      </span>
                    </div>
                  </div>

                  {workedDuration && (
                    <div className="pt-2 border-t border-border/40 flex items-center justify-between">
                      <span className="text-xs font-medium text-muted-foreground">Worked</span>
                      <span className="text-sm font-mono font-extrabold text-foreground">{workedDuration}</span>
                    </div>
                  )}
                </div>
              ) : (
                <div className="pt-3 border-t border-border/40 space-y-0.5">
                  <span className="text-xs font-medium text-muted-foreground block">Scheduled</span>
                  <span className="text-sm font-mono font-bold text-foreground block">
                    {shift.scheduledStart} – {shift.scheduledEnd}
                  </span>
                </div>
              )}
            </div>

            {/* Department Breakdown Section */}
            {hasMultipleSegments && (
              <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-3">
                <div className="flex items-center justify-between border-b border-border/40 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
                    Department Breakdown
                  </span>
                  <span className="text-[10px] font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-full">
                    {timeline.length} Segments
                  </span>
                </div>

                <div className="space-y-2.5">
                  {timeline.map((seg, idx) => (
                    <div key={seg.id} className="space-y-1">
                      {idx > 0 && <div className="border-t border-border/30 my-2" />}
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-bold text-foreground">
                          {seg.department}
                        </span>
                        <span className="text-xs font-mono font-extrabold text-primary">
                          {seg.formattedDuration}
                        </span>
                      </div>
                      <div className="flex items-center justify-between text-xs font-mono text-muted-foreground">
                        <span>{seg.startTime} ↓ {seg.endTime}</span>
                      </div>
                    </div>
                  ))}
                </div>

                {workedDuration && (
                  <div className="pt-2 border-t border-border/40 flex items-center justify-between text-xs font-mono">
                    <span className="font-semibold text-muted-foreground">Total Worked</span>
                    <span className="font-extrabold text-foreground">{workedDuration}</span>
                  </div>
                )}
              </div>
            )}

            {/* Reflection Section (Adaptive: sentence case header, renders only when mood or notes exist) */}
            {(shift.mood || shift.notes) && (
              <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-2.5">
                <h5 className="text-xs font-semibold text-muted-foreground">
                  Reflection
                </h5>

                {shift.mood && (
                  <div className="flex items-center gap-2">
                    {getMoodIcon(shift.mood)}
                    <span className="text-xs font-bold text-foreground">
                      {getMoodLabel(shift.mood)}
                    </span>
                  </div>
                )}

                {shift.notes && (
                  <div className="pt-2 border-t border-border/40 space-y-1">
                    <span className="text-[11px] font-medium text-muted-foreground block">Notes</span>
                    <div className="flex items-start gap-2">
                      <FileText className="h-3.5 w-3.5 text-muted-foreground shrink-0 mt-0.5" />
                      <p className="text-xs text-foreground/90 font-medium leading-relaxed">
                        {shift.notes}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : leave ? (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-purple-700 dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Palmtree className="h-4 w-4 shrink-0 text-purple-500" />
                  {leave.leaveType === "half" || leave.daysCount === 0.5 ? "Half Day Leave" : "Full Day Leave"}
                </span>
                <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-300">
                  {leave.daysCount} Day
                </span>
              </div>
              {leave.reason && (
                <p className="text-xs font-medium text-foreground pt-1">
                  Reason: {leave.reason}
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              {onEditLeave && (
                <Button
                  variant="outline"
                  onClick={() => {
                    onClose();
                    onEditLeave(leave);
                  }}
                  className="h-10 rounded-xl font-bold border-border text-foreground hover:bg-muted text-xs gap-1.5 cursor-pointer"
                >
                  <Edit3 className="h-3.5 w-3.5 text-primary" />
                  <span>Edit Leave</span>
                </Button>
              )}
              {onDeleteLeave && (
                <Button
                  onClick={() => {
                    onDeleteLeave(leave.id);
                    onClose();
                  }}
                  className="h-10 rounded-xl font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-xs gap-1.5 cursor-pointer shadow-2xs"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Leave</span>
                </Button>
              )}
            </div>
          </div>
        ) : (
          <div className="py-6 text-center space-y-4">
            <div className="h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
              <CalendarX2 className="h-6 w-6" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-foreground">
                {isFutureDate ? "No shift scheduled" : "No shift recorded"}
              </h4>
              <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                {isFutureDate
                  ? `No shift scheduled for ${formattedDate}.`
                  : `Nothing logged for ${formattedDate}.`}
              </p>
            </div>

            {isFutureDate && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  size="lg"
                  onClick={() => {
                    onClose();
                    onScheduleForDate(dateString);
                  }}
                  className="h-11 rounded-2xl font-bold bg-primary text-primary-foreground text-xs gap-1.5 shadow-xs cursor-pointer"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>Schedule Shift</span>
                </Button>

                {onMarkLeaveForDate && (
                  <Button
                    size="lg"
                    variant="outline"
                    onClick={() => {
                      onClose();
                      onMarkLeaveForDate(dateString);
                    }}
                    className="h-11 rounded-2xl font-bold border-purple-500/30 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10 text-xs gap-1.5 cursor-pointer"
                  >
                    <Palmtree className="h-4 w-4 text-purple-500" />
                    <span>Mark Leave</span>
                  </Button>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Delete Confirmation Alert Modal */}
      {isConfirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in-0">
          <div className="w-full max-w-xs bg-card rounded-3xl border border-border p-5 space-y-4 shadow-2xl text-center animate-in zoom-in-95">
            <div className="h-10 w-10 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <Trash2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-foreground">Delete Scheduled Shift?</h4>
              <p className="text-xs text-muted-foreground">
                This scheduled shift will be permanently removed.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsConfirmDeleteOpen(false)}
                className="rounded-xl font-semibold border-border cursor-pointer text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleConfirmDelete}
                className="rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer text-xs shadow-xs"
              >
                Delete Shift
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
