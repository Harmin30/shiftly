"use client";

import { useState } from "react";
import type { PersonalShift, ShiftMood, LeaveEntry } from "@/lib/store/types";
import { Building2, Stethoscope, Clock, Calendar as CalendarIcon, MoreVertical, Edit3, Trash2, X, AlertCircle, Smile, Meh, Frown, Palmtree, FileText } from "lucide-react";
import { StatusBadge, type StatusBadgeProps } from "@/features/home/components";
import { formatDoctorTitle } from "@/features/home/components/home-header";
import { calculateWorkedDurationString } from "@/features/home/utils/time-utils";
import { getDepartmentTimeline } from "@/features/activity/utils/activity-utils";
import { Button } from "@/components/ui/button";
import { Portal } from "@/components/ui/portal";

export interface ShiftDetailSheetProps {
  isOpen: boolean;
  onClose: () => void;
  dateString: string;
  shift?: PersonalShift;
  leave?: LeaveEntry;
  doctorName?: string;
  onScheduleForDate: (dateStr: string) => void;
  onEditShift?: (shift: PersonalShift) => void;
  onDeleteShift?: (shiftId: string) => void;
  onMarkLeaveForDate?: (dateStr: string) => void;
  onEditLeave?: (leave: LeaveEntry) => void;
  onDeleteLeave?: (leaveId: string) => void;
}

function getMoodIcon(mood?: ShiftMood) {
  switch (mood) {
    case "great":
    case "good":
      return <Smile className="h-4 w-4 text-emerald-500 shrink-0" />;
    case "normal":
      return <Meh className="h-4 w-4 text-amber-500 shrink-0" />;
    case "tough":
    case "exhausting":
      return <Frown className="h-4 w-4 text-rose-500 shrink-0" />;
    default:
      return null;
  }
}

function getMoodLabel(mood?: ShiftMood) {
  switch (mood) {
    case "great":
    case "good":
      return "Good Shift";
    case "normal":
      return "Normal Shift";
    case "tough":
    case "exhausting":
      return "Tough Shift";
    default:
      return "Shift Logged";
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
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState(false);

  if (!isOpen) return null;

  const dateObj = new Date(dateString + "T00:00:00");
  const formattedDate = isNaN(dateObj.getTime())
    ? dateString
    : new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(dateObj);

  const workedDuration = shift?.actualStart
    ? calculateWorkedDurationString(shift.actualStart, shift.actualEnd, shift.breakMinutes || 0)
    : "8h";

  const timeline = shift ? getDepartmentTimeline(shift) : [];

  const handleConfirmDelete = () => {
    if (shift && onDeleteShift) {
      onDeleteShift(shift.id);
      setIsConfirmDeleteOpen(false);
      setIsMenuOpen(false);
      onClose();
    }
  };

  return (
    <Portal>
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
              {shift && (onEditShift || onDeleteShift) && (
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
                    <>
                      <div
                        className="fixed inset-0 z-40"
                        onClick={() => setIsMenuOpen(false)}
                      />
                      <div className="absolute right-0 top-10 z-50 w-44 bg-card rounded-2xl border border-border shadow-2xl p-1.5 space-y-0.5 animate-in fade-in-0 zoom-in-95">
                        {onEditShift && (
                          <button
                            type="button"
                            onClick={() => {
                              setIsMenuOpen(false);
                              onEditShift(shift);
                            }}
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer text-left"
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
                            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors cursor-pointer text-left"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Delete Shift</span>
                          </button>
                        )}
                      </div>
                    </>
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

          {!shift && !leave ? (
            /* Empty State for Unscheduled Date: Action Sheet with Schedule Shift & Mark Leave */
            <div className="py-6 text-center space-y-4">
              <div className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
                <CalendarIcon className="h-6 w-6" />
              </div>
              <div className="space-y-1">
                <h4 className="text-base font-bold text-foreground">No Schedule for this Date</h4>
                <p className="text-xs text-muted-foreground max-w-xs mx-auto">
                  Select an action to schedule a shift or mark time off for this day.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <Button
                  type="button"
                  onClick={() => {
                    onClose();
                    onScheduleForDate(dateString);
                  }}
                  className="h-11 rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm cursor-pointer text-xs"
                >
                  Schedule Shift
                </Button>

                {onMarkLeaveForDate && (
                  <Button
                    type="button"
                    onClick={() => {
                      onClose();
                      onMarkLeaveForDate(dateString);
                    }}
                    className="h-11 rounded-2xl font-bold bg-purple-600 hover:bg-purple-700 text-white text-xs cursor-pointer gap-1.5 shadow-sm"
                  >
                    <Palmtree className="h-4 w-4 text-white" />
                    <span>Mark Leave</span>
                  </Button>
                )}
              </div>
            </div>
          ) : leave ? (
            /* Scheduled Leave Details */
            <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-extrabold text-purple-700 dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                  <Palmtree className="h-4 w-4 shrink-0 text-purple-500" />
                  {leave.leaveType === "half" || leave.daysCount === 0.5 ? "Half Day Leave" : "Full Day Leave"}
                </span>
                <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-300">
                  {leave.daysCount || (leave.leaveType === "half" ? 0.5 : 1)} Day
                </span>
              </div>

              {leave.reason && (
                <div className="pt-2 border-t border-purple-500/20 space-y-1">
                  <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                    Reason
                  </span>
                  <p className="text-xs text-foreground font-medium flex items-start gap-1.5">
                    <FileText className="h-3.5 w-3.5 text-purple-500 shrink-0 mt-0.5" />
                    <span>{leave.reason}</span>
                  </p>
                </div>
              )}

              {/* Action Buttons for Leave */}
              <div className="grid grid-cols-2 gap-2 pt-2 border-t border-purple-500/20">
                {onEditLeave && (
                  <Button
                    type="button"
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
                    type="button"
                    onClick={() => {
                      onClose();
                      onDeleteLeave(leave.id);
                    }}
                    className="h-10 rounded-xl font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-xs gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete Leave</span>
                  </Button>
                )}
              </div>
            </div>
          ) : shift ? (
            /* Scheduled/Completed Shift Details */
            <div className="space-y-4">
              {/* Status Badge */}
              <div className="flex items-center justify-between pb-2 border-b border-border/40">
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                  Shift Status
                </span>
                <StatusBadge status={(shift.status === "on_break" ? "on_break" : shift.status) as StatusBadgeProps["status"]} />
              </div>

              {/* Hospital & Department Information */}
              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Hospital / Clinic
                  </span>
                  <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <Building2 className="h-4 w-4 text-primary" />
                    {shift.hospital}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border/40">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Primary Department
                  </span>
                  <span className="text-sm font-bold text-foreground flex items-center gap-1.5">
                    <Stethoscope className="h-4 w-4 text-primary" />
                    {shift.department}
                  </span>
                </div>
              </div>

              {/* Timings */}
              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Shift Type
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-primary bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/20">
                    {shift.shiftType}
                  </span>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-border/40">
                  <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                    Scheduled
                  </span>
                  <span className="text-xs font-mono font-bold text-foreground flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-muted-foreground" />
                    {shift.scheduledStart} → {shift.scheduledEnd}
                  </span>
                </div>
                {(shift.actualStart || shift.actualEnd) && (
                  <div className="flex items-center justify-between pt-2 border-t border-border/40">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      Actual Logged
                    </span>
                    <span className="text-xs font-mono font-bold text-primary flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-primary" />
                      {shift.actualStart || "--:--"} → {shift.actualEnd || "--:--"}
                    </span>
                  </div>
                )}
                {shift.breakMinutes && shift.breakMinutes > 0 ? (
                  <div className="flex items-center justify-between pt-2 border-t border-border/40">
                    <span className="text-xs font-bold text-muted-foreground uppercase tracking-wider">
                      Break Duration
                    </span>
                    <span className="text-xs font-mono font-bold text-amber-600 dark:text-amber-400">
                      {shift.breakMinutes} mins
                    </span>
                  </div>
                ) : null}
              </div>

              {/* Worked Duration Calculation */}
              <div className="p-3.5 rounded-2xl bg-primary/5 border border-primary/20 flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-primary">
                  Total Worked Duration
                </span>
                <span className="text-sm font-mono font-black text-primary">
                  {workedDuration}
                </span>
              </div>

              {/* Department Segments (Timeline View) */}
              <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-2">
                <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                  Department Timeline
                </span>
                {timeline.length > 0 ? (
                  <div className="space-y-2 pt-1">
                    {timeline.map((item) => (
                      <div
                        key={item.id}
                        className="flex items-center justify-between text-xs p-2 rounded-xl bg-card border border-border/40"
                      >
                        <div className="flex items-center gap-1.5">
                          <Stethoscope className="h-3.5 w-3.5 text-primary shrink-0" />
                          <span className="font-semibold text-foreground">{item.department}</span>
                          {item.isCurrent && (
                            <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                              Current
                            </span>
                          )}
                        </div>
                        <div className="flex items-center gap-1 text-[11px] font-mono">
                          <span className="text-muted-foreground">{item.startTime} - {item.endTime}</span>
                          <span className="font-extrabold text-primary">({item.formattedDuration})</span>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground">No segments recorded for this shift.</p>
                )}
              </div>

              {/* Reflection / Notes */}
              {(shift.notes || shift.mood) && (
                <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/60 space-y-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground block">
                    Shift Reflection & Notes
                  </span>

                  {shift.mood && (
                    <div className="flex items-center gap-2 text-xs font-semibold text-foreground pt-1">
                      {getMoodIcon(shift.mood)}
                      <span>{getMoodLabel(shift.mood)}</span>
                    </div>
                  )}

                  {shift.notes && (
                    <p className="text-xs text-foreground/90 whitespace-pre-wrap leading-relaxed pt-1 bg-card p-2.5 rounded-xl border border-border/40">
                      {shift.notes}
                    </p>
                  )}
                </div>
              )}
            </div>
          ) : null}
        </div>

        {/* Delete Confirmation Modal */}
        {isConfirmDeleteOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in-0">
            <div className="w-full max-w-sm bg-card rounded-3xl border border-border p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
              <div className="flex items-start gap-3 text-left">
                <div className="h-10 w-10 rounded-2xl bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
                  <AlertCircle className="h-5 w-5" />
                </div>
                <div className="space-y-1">
                  <h4 className="text-base font-bold text-foreground">Delete Shift?</h4>
                  <p className="text-xs text-muted-foreground">
                    Are you sure you want to delete this shift? This action cannot be undone.
                  </p>
                </div>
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
    </Portal>
  );
}
