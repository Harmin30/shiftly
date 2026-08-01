"use client";

import { useState } from "react";
import type { PersonalShift, ShiftMood, LeaveEntry } from "@/lib/store/types";
import {
  Building2,
  Clock,

  Calendar as CalendarIcon,
  MoreVertical,
  Edit3,
  Trash2,
  X,
  Smile,
  Meh,
  Frown,
  Palmtree,
  Plus,
} from "lucide-react";
import { StatusBadge } from "@/features/home/components";
import { formatDoctorTitle } from "@/features/home/components/home-header";
import { calculateWorkedDurationString } from "@/features/home/utils/time-utils";
import { getDepartmentTimeline } from "@/features/activity/utils/activity-utils";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";

export interface ShiftDetailSheetProps {
  isOpen: boolean;
  onClose: () => void;
  dateString: string;
  shifts?: PersonalShift[];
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
  shifts = [],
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
  const [openMenuShiftId, setOpenMenuShiftId] = useState<string | null>(null);
  const [confirmDeleteShiftId, setConfirmDeleteShiftId] = useState<string | null>(null);

  const dateObj = new Date(dateString + "T00:00:00");
  const formattedDate = isNaN(dateObj.getTime())
    ? dateString
    : new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(dateObj);

  const allShifts = shifts.length > 0 ? shifts : shift ? [shift] : [];

  const handleConfirmDelete = (shiftId: string) => {
    if (onDeleteShift) {
      onDeleteShift(shiftId);
      setConfirmDeleteShiftId(null);
      setOpenMenuShiftId(null);
    }
  };

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} showCloseButton={false}>
      <div className="space-y-4 select-text">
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

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Leave Banner */}
        {leave && (
          <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-4 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
                <Palmtree className="h-4 w-4" />
                <span>{leave.leaveType === "half" ? "Half Day Leave" : "Full Day Leave"}</span>
              </span>
              <div className="flex items-center gap-1">
                {onEditLeave && (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onEditLeave(leave);
                    }}
                    className="p-1 rounded-lg hover:bg-purple-500/20 text-purple-700 dark:text-purple-300"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                )}
                {onDeleteLeave && (
                  <button
                    type="button"
                    onClick={() => {
                      onDeleteLeave(leave.id);
                      onClose();
                    }}
                    className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-500"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
            {leave.reason && (
              <p className="text-xs text-muted-foreground">Note: {leave.reason}</p>
            )}
          </div>
        )}

        {/* Shift Cards List (Multiple Shifts Stacked Vertically) */}
        {allShifts.length > 0 ? (
          <div className="space-y-4">
            {allShifts.map((currentShift) => {
              const workedDuration = currentShift.actualStart
                ? calculateWorkedDurationString(
                    currentShift.actualStart,
                    currentShift.actualEnd,
                    currentShift.breakMinutes || 0
                  )
                : "8h";

              const timeline = getDepartmentTimeline(currentShift);
              const isMenuOpen = openMenuShiftId === currentShift.id;
              const isDeleting = confirmDeleteShiftId === currentShift.id;

              return (
                <div
                  key={currentShift.id}
                  className="rounded-3xl border border-border/80 bg-card p-5 space-y-4 shadow-xs relative overflow-hidden"
                >
                  {/* Card Top Row */}
                  <div className="flex items-center justify-between border-b border-border/40 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-bold text-foreground">
                        {currentShift.shiftName || `${currentShift.department} Shift`}
                      </span>
                      <StatusBadge status={currentShift.status} />
                    </div>

                    <div className="flex items-center gap-1 relative">
                      {(onEditShift || onDeleteShift) && (
                        <button
                          type="button"
                          onClick={() => setOpenMenuShiftId(isMenuOpen ? null : currentShift.id)}
                          aria-label="Manage Shift Options"
                          className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                        >
                          <MoreVertical className="h-3.5 w-3.5" />
                        </button>
                      )}

                      {isMenuOpen && (
                        <>
                          <div
                            className="fixed inset-0 z-40"
                            onClick={() => setOpenMenuShiftId(null)}
                          />
                          <div className="absolute right-0 top-8 z-50 w-44 bg-card rounded-2xl border border-border shadow-2xl p-1.5 space-y-0.5 animate-in fade-in-0 zoom-in-95">
                            {onEditShift && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuShiftId(null);
                                  onClose();
                                  onEditShift(currentShift);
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
                                  setOpenMenuShiftId(null);
                                  setConfirmDeleteShiftId(currentShift.id);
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
                  </div>

                  {/* Inline Delete Confirmation */}
                  {isDeleting && (
                    <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/30 space-y-2 text-xs">
                      <p className="font-bold text-rose-600 dark:text-rose-400">
                        Delete this shift?
                      </p>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleConfirmDelete(currentShift.id)}
                          className="px-3 py-1.5 rounded-xl bg-rose-600 text-white font-bold cursor-pointer"
                        >
                          Confirm Delete
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDeleteShiftId(null)}
                          className="px-3 py-1.5 rounded-xl border border-border font-semibold cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    </div>
                  )}

                  {/* Shift Details Body */}
                  <div className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                          Hospital
                        </span>
                        <span className="font-semibold text-foreground flex items-center gap-1 truncate">
                          <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
                          {currentShift.hospital}
                        </span>
                      </div>

                      <div className="space-y-0.5">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                          Time Range
                        </span>
                        <span className="font-mono font-bold text-foreground flex items-center gap-1">
                          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                          {currentShift.scheduledStart} – {currentShift.scheduledEnd}
                          {currentShift.status === "completed" && (
                            <span className="text-muted-foreground text-[11px] font-normal">({workedDuration})</span>
                          )}
                        </span>
                      </div>

                    </div>

                    {/* Department Timeline */}
                    {timeline.length > 0 && (
                      <div className="space-y-1 pt-1 border-t border-border/30">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                          Department Timeline
                        </span>
                        <div className="space-y-1 rounded-xl bg-muted/30 p-2 text-xs font-mono">
                          {timeline.map((seg) => (
                            <div key={seg.id} className="flex items-center justify-between">
                              <span className="font-bold text-foreground">{seg.department}</span>
                              <span className="text-muted-foreground">{seg.startTime} → {seg.endTime}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Mood & Reflection Notes */}
                    {(currentShift.mood || currentShift.notes) && (
                      <div className="pt-2 border-t border-border/30 space-y-1 text-xs">
                        <div className="flex items-center gap-1.5 font-bold text-foreground">
                          {getMoodIcon(currentShift.mood)}
                          <span>{getMoodLabel(currentShift.mood)}</span>
                        </div>
                        {currentShift.notes && (
                          <p className="text-muted-foreground italic">&ldquo;{currentShift.notes}&rdquo;</p>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {/* + Add Another Shift CTA */}
            <Button
              type="button"
              onClick={() => {
                onClose();
                onScheduleForDate(dateString);
              }}
              className="w-full h-11 rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm cursor-pointer text-xs gap-1.5"
            >
              <Plus className="h-4 w-4" />
              <span>Add Another Shift for This Day</span>
            </Button>
          </div>
        ) : !leave ? (
          /* Empty Date Action Sheet */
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
                className="h-11 rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm cursor-pointer text-xs gap-1"
              >
                <Plus className="h-4 w-4" />
                <span>Add Shift</span>
              </Button>

              {onMarkLeaveForDate && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => {
                    onClose();
                    onMarkLeaveForDate(dateString);
                  }}
                  className="h-11 rounded-2xl font-bold border-purple-500/30 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10 cursor-pointer text-xs gap-1"
                >
                  <Palmtree className="h-4 w-4 text-purple-500" />
                  <span>Mark Leave</span>
                </Button>
              )}
            </div>
          </div>
        ) : null}
      </div>
    </BottomSheet>
  );
}
