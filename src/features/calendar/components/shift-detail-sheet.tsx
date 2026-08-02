"use client";

import { useState, useEffect } from "react";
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
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { StatusBadge } from "@/features/home/components";
import { formatDoctorTitle } from "@/features/home/components/home-header";
import { formatHumanDurationFromSeconds } from "@/features/home/utils/time-utils";
import { ShiftTimingEngine } from "@/features/shifts/utils/shift-timing-engine";
import { getDepartmentTimeline } from "@/features/activity/utils/activity-utils";
import { Button } from "@/components/ui/button";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Portal } from "@/components/ui/portal";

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
      return <Smile className="h-3.5 w-3.5 text-emerald-500 shrink-0" />;
    case "normal":
      return <Meh className="h-3.5 w-3.5 text-amber-500 shrink-0" />;
    case "tough":
    case "exhausting":
      return <Frown className="h-3.5 w-3.5 text-rose-500 shrink-0" />;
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

interface ContextMenuState {
  shift: PersonalShift;
  top?: number;
  bottom?: number;
  right: number;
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
  const [contextMenu, setContextMenu] = useState<ContextMenuState | null>(null);
  const [confirmDeleteShiftId, setConfirmDeleteShiftId] = useState<string | null>(null);
  const [expandedShiftIds, setExpandedShiftIds] = useState<Set<string>>(new Set());

  // Close context menu on scroll or Escape key
  useEffect(() => {
    if (!contextMenu) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setContextMenu(null);
    };

    const handleScroll = () => setContextMenu(null);

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("scroll", handleScroll, true);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("scroll", handleScroll, true);
    };
  }, [contextMenu]);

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
      setContextMenu(null);
    }
  };

  const toggleExpanded = (shiftId: string) => {
    setExpandedShiftIds((prev) => {
      const next = new Set(prev);
      if (next.has(shiftId)) {
        next.delete(shiftId);
      } else {
        next.add(shiftId);
      }
      return next;
    });
  };

  return (
    <>
      <BottomSheet isOpen={isOpen} onClose={onClose} showCloseButton={false}>
      {/* Fixed header */}
      <div className="flex items-start justify-between pb-3 border-b border-border/40">
        <div className="space-y-0.5">
          <h3 className="text-lg font-black tracking-tight text-foreground leading-tight">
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
        <div className="rounded-2xl border border-purple-500/30 bg-purple-500/10 p-3 mt-3">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-purple-700 dark:text-purple-300 flex items-center gap-1.5">
              <Palmtree className="h-3.5 w-3.5" />
              <span>{leave.leaveType === "half" ? "Half Day Leave" : "Full Day Leave"}</span>
            </span>
            <div className="flex items-center gap-1">
              {onEditLeave && (
                <button
                  type="button"
                  onClick={() => { onClose(); onEditLeave(leave); }}
                  className="p-1 rounded-lg hover:bg-purple-500/20 text-purple-700 dark:text-purple-300"
                >
                  <Edit3 className="h-3.5 w-3.5" />
                </button>
              )}
              {onDeleteLeave && (
                <button
                  type="button"
                  onClick={() => { onDeleteLeave(leave.id); onClose(); }}
                  className="p-1 rounded-lg hover:bg-rose-500/20 text-rose-500"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          </div>
          {leave.reason && (
            <p className="text-xs text-muted-foreground mt-1">Note: {leave.reason}</p>
          )}
        </div>
      )}

      {/* Shift Cards — scrollable list + pinned action */}
      {allShifts.length > 0 ? (
        <div className="flex flex-col mt-3">
          {/* Independently scrollable shift card list */}
          <div className="overflow-y-auto space-y-2.5 pb-2">
            {allShifts.map((currentShift) => {
              const workedDuration = formatHumanDurationFromSeconds(ShiftTimingEngine.getWorkedDurationSeconds(currentShift));

              const timeline = getDepartmentTimeline(currentShift);
              const isDeleting = confirmDeleteShiftId === currentShift.id;
              const isExpanded = expandedShiftIds.has(currentShift.id);
              // Only show the expand toggle when there are 2+ department segments
              const hasTimeline = timeline.length > 1;

              const timeRange = `${currentShift.actualStart || currentShift.scheduledStart} → ${
                currentShift.actualEnd || currentShift.scheduledEnd
              }`;

              return (
                <div
                  key={currentShift.id}
                  className="rounded-2xl border border-border/70 bg-card shadow-xs relative overflow-hidden"
                >
                  {/* ── Compact collapsed summary (always visible) ── */}
                  <div className="px-4 pt-3.5 pb-3 space-y-2">

                    {/* Row 1: Shift name + status + menu */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span className="text-sm font-bold text-foreground leading-tight truncate">
                          {currentShift.shiftName || `${currentShift.department} Shift`}
                        </span>
                        <StatusBadge status={currentShift.status} size="sm" />
                      </div>

                      {/* Smart Context Menu trigger */}
                      {(onEditShift || onDeleteShift) && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            const rect = e.currentTarget.getBoundingClientRect();
                            const viewportHeight = window.innerHeight;
                            const viewportWidth = window.innerWidth;
                            const spaceBelow = viewportHeight - rect.bottom;
                            const openUp = spaceBelow < 160;
                            const rightOffset = Math.max(12, viewportWidth - rect.right);

                            if (openUp) {
                              setContextMenu({
                                shift: currentShift,
                                bottom: viewportHeight - rect.top + 6,
                                right: rightOffset,
                              });
                            } else {
                              setContextMenu({
                                shift: currentShift,
                                top: rect.bottom + 6,
                                right: rightOffset,
                              });
                            }
                          }}
                          aria-label="Manage Shift Options"
                          className="h-6 w-6 rounded-full bg-muted/70 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
                        >
                          <MoreVertical className="h-3 w-3" />
                        </button>
                      )}
                    </div>

                    {/* Inline Delete Confirmation */}
                    {isDeleting && (
                      <div className="p-2.5 rounded-xl bg-rose-500/10 border border-rose-500/30 space-y-2">
                        <p className="text-xs font-bold text-rose-600 dark:text-rose-400">Delete this shift?</p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => handleConfirmDelete(currentShift.id)}
                            className="px-3 py-1.5 rounded-xl bg-rose-600 text-white text-xs font-bold cursor-pointer"
                          >
                            Confirm Delete
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteShiftId(null)}
                            className="px-3 py-1.5 rounded-xl border border-border text-xs font-semibold cursor-pointer"
                          >
                            Cancel
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Row 2: Hospital */}
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
                      <span className="text-xs font-medium text-muted-foreground truncate">
                        {currentShift.hospital}
                      </span>
                    </div>

                    {/* Row 3: Time range (never truncated) + worked duration inline */}
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-start gap-1.5 min-w-0">
                        <Clock className="h-3.5 w-3.5 text-primary shrink-0 mt-[1px]" />
                        {/*
                          break-all is intentional: ensures long time strings like
                          "01:14 AM → 01:18 AM" wrap rather than clip at any screen size.
                        */}
                        <span className="text-xs font-mono font-bold text-foreground break-all leading-snug">
                          {timeRange}
                        </span>
                      </div>
                      {(currentShift.status === "completed" || currentShift.actualEnd) && (
                        <span className="text-xs font-mono font-black text-primary shrink-0 whitespace-nowrap">
                          {workedDuration}
                        </span>
                      )}
                    </div>

                    {/* Row 4: Mood (compact inline chip) */}
                    {currentShift.mood && (
                      <div className="flex items-center gap-1.5">
                        {getMoodIcon(currentShift.mood)}
                        <span className="text-[11px] font-semibold text-muted-foreground">
                          {getMoodLabel(currentShift.mood)}
                        </span>
                        {currentShift.notes && (
                          <span className="text-[11px] text-muted-foreground/60 italic truncate max-w-[140px]">
                            — {currentShift.notes}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* ── Expand / Collapse toggle for department timeline ── */}
                  {hasTimeline && (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(currentShift.id)}
                      className="w-full flex items-center justify-center gap-1.5 py-2 border-t border-border/40 text-[11px] font-semibold text-muted-foreground hover:text-foreground hover:bg-muted/30 transition-colors cursor-pointer"
                    >
                      {isExpanded ? (
                        <>
                          <ChevronUp className="h-3 w-3" />
                          <span>Hide Timeline</span>
                        </>
                      ) : (
                        <>
                          <ChevronDown className="h-3 w-3" />
                          <span>Department Timeline · {timeline.length} depts</span>
                        </>
                      )}
                    </button>
                  )}

                  {/* ── Expanded: Lightweight timeline (dashed connector) ── */}
                  {isExpanded && hasTimeline && (
                    <div className="px-4 pb-4 pt-1 border-t border-border/30 animate-in fade-in-0 slide-in-from-top-1 duration-150">
                      {timeline.map((seg, idx) => (
                        <div key={seg.id}>
                          {/* Dashed vertical connector between segments */}
                          {idx > 0 && (
                            <div className="ml-3.5 border-l-2 border-dashed border-border/40 h-3" />
                          )}
                          <div className="pt-2 flex items-start justify-between gap-3">
                            <div className="space-y-0.5 min-w-0">
                              <p className="text-xs font-extrabold text-foreground leading-tight">
                                {seg.department}
                              </p>
                              <p className="text-[11px] font-mono text-muted-foreground leading-tight">
                                {seg.startTime} → {seg.endTime}
                              </p>
                            </div>
                            <span className="text-xs font-mono font-black text-primary shrink-0 whitespace-nowrap pt-0.5">
                              {seg.formattedDuration}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* ── Pinned "Add Another Shift" — outside the scroll area ── */}
          <div className="pt-3 border-t border-border/30 mt-1">
            <Button
              type="button"
              onClick={() => {
                onClose();
                onScheduleForDate(dateString);
              }}
              className="w-full h-10 rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm cursor-pointer text-xs gap-1.5"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add Another Shift for This Day</span>
            </Button>
          </div>
        </div>
      ) : !leave ? (
        /* Empty Date Action Sheet */
        <div className="py-6 text-center space-y-4 mt-3">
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
              onClick={() => { onClose(); onScheduleForDate(dateString); }}
              className="h-11 rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm cursor-pointer text-xs gap-1"
            >
              <Plus className="h-4 w-4" />
              <span>Add Shift</span>
            </Button>

            {onMarkLeaveForDate && (
              <Button
                type="button"
                variant="outline"
                onClick={() => { onClose(); onMarkLeaveForDate(dateString); }}
                className="h-11 rounded-2xl font-bold border-purple-500/30 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10 cursor-pointer text-xs gap-1"
              >
                <Palmtree className="h-4 w-4 text-purple-500" />
                <span>Mark Leave</span>
              </Button>
            )}
          </div>
        </div>
      ) : null}
    </BottomSheet>

    {/* Smart Contextual Dropdown Menu */}
    {contextMenu && (
      <Portal>
        {/* Transparent backdrop overlay for outside tap */}
        <div
          className="fixed inset-0 z-[60]"
          onClick={() => setContextMenu(null)}
          onContextMenu={(e) => {
            e.preventDefault();
            setContextMenu(null);
          }}
        />

        {/* Contextual Dropdown Box */}
        <div
          style={{
            position: "fixed",
            right: `${contextMenu.right}px`,
            ...(contextMenu.top !== undefined ? { top: `${contextMenu.top}px` } : {}),
            ...(contextMenu.bottom !== undefined ? { bottom: `${contextMenu.bottom}px` } : {}),
          }}
          className="z-[61] w-48 bg-card/95 backdrop-blur-md rounded-2xl border border-border/80 shadow-2xl p-1 space-y-0.5 animate-in fade-in-0 zoom-in-95 duration-150 text-card-foreground select-none"
        >
          {onEditShift && (
            <button
              type="button"
              onClick={() => {
                const target = contextMenu.shift;
                setContextMenu(null);
                onClose();
                onEditShift(target);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-foreground hover:bg-muted active:bg-muted/80 rounded-xl transition-colors cursor-pointer text-left"
            >
              <Edit3 className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Edit Shift</span>
            </button>
          )}

          {onDeleteShift && (
            <button
              type="button"
              onClick={() => {
                const target = contextMenu.shift;
                setContextMenu(null);
                setConfirmDeleteShiftId(target.id);
              }}
              className="w-full flex items-center gap-2.5 px-3 py-2.5 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 active:bg-rose-500/15 rounded-xl transition-colors cursor-pointer text-left"
            >
              <Trash2 className="h-3.5 w-3.5 text-rose-500 shrink-0" />
              <span>Delete Shift</span>
            </button>
          )}
        </div>
      </Portal>
    )}
    </>
  );
}
