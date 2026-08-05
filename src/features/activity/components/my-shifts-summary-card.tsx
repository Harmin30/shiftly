"use client";

import { useState } from "react";
import type { PersonalShift, ShiftMood } from "@/lib/store/types";
import { Building2, Clock, Smile, Meh, Frown, MoreVertical, Edit3, Trash2 } from "lucide-react";
import { computeShiftAnalytics } from "@/features/activity/utils/activity-utils";
import { StatusBadge } from "@/features/home/components/status-badge";
import { DepartmentTimeline } from "@/features/shifts/components/department-timeline";
import { Portal } from "@/components/ui/portal";

export interface MyShiftsSummaryCardProps {
  shift: PersonalShift;
  searchQuery?: string;
  onClick?: (shift: PersonalShift) => void;
  onEditShift?: (shift: PersonalShift) => void;
  onDeleteShift?: (shift: PersonalShift) => void;
}

export function HighlightText({ text, query }: { text: string; query?: string }) {
  if (!query || !query.trim()) return <>{text}</>;

  const trimmedQuery = query.trim();
  const parts = text.split(new RegExp(`(${trimmedQuery.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));

  return (
    <>
      {parts.map((part, index) =>
        part.toLowerCase() === trimmedQuery.toLowerCase() ? (
          <mark key={index} className="bg-primary/25 text-foreground font-extrabold rounded-xs px-0.5 underline decoration-primary">
            {part}
          </mark>
        ) : (
          part
        )
      )}
    </>
  );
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
      return "Logged";
  }
}

export function MyShiftsSummaryCard({
  shift,
  searchQuery = "",
  onClick,
  onEditShift,
  onDeleteShift,
}: MyShiftsSummaryCardProps) {
  const analytics = computeShiftAnalytics(shift);
  const workedDuration = analytics.workedTimeFormatted;
  const timingsDisplay = analytics.timingsDisplay;
  const overtimeMins = analytics.overtimeMinutes;

  const [menuPosition, setMenuPosition] = useState<{ top?: number; bottom?: number; right: number } | null>(null);

  const isCompleted = shift.status === "completed";
  const shiftTypeLabel = shift.shiftType
    ? shift.shiftType.charAt(0).toUpperCase() + shift.shiftType.slice(1)
    : "Custom";

  const shiftTitle = shift.shiftName || `${shiftTypeLabel} Shift`;

  const handleOpenMenu = (e: React.MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const rect = e.currentTarget.getBoundingClientRect();
    const viewportHeight = window.innerHeight;
    const viewportWidth = window.innerWidth;

    const spaceBelow = viewportHeight - rect.bottom;
    const openUp = spaceBelow < 140;
    const rightOffset = Math.max(16, viewportWidth - rect.right);

    if (openUp) {
      setMenuPosition({
        bottom: viewportHeight - rect.top + 6,
        right: rightOffset,
      });
    } else {
      setMenuPosition({
        top: rect.bottom + 6,
        right: rightOffset,
      });
    }
  };

  return (
    <div
      onClick={() => onClick?.(shift)}
      className="relative w-full p-4 sm:p-4.5 rounded-3xl bg-card border border-border/60 hover:border-primary/40 shadow-2xs transition-all space-y-3 select-none group"
    >
      {/* 1. Top Row: Title + Status Indicator + 3-Dots Action Button */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <h4 className="text-sm sm:text-base font-extrabold text-foreground truncate tracking-tight">
            <HighlightText text={shiftTitle} query={searchQuery} />
          </h4>
          <div className="shrink-0">
            <StatusBadge status={shift.status} size="sm" />
          </div>
        </div>

        {/* 3-Dots Menu Button */}
        {(onEditShift || onDeleteShift) && (
          <button
            type="button"
            onClick={handleOpenMenu}
            aria-label="Shift Options"
            className="h-7 w-7 rounded-xl bg-muted/50 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* 2. Subtitle Row: Hospital & Department */}
      <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium truncate">
        <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
        <span className="font-semibold text-foreground truncate">
          <HighlightText text={shift.hospital} query={searchQuery} />
        </span>
        <span className="text-muted-foreground/60">•</span>
        <span className="truncate">
          <HighlightText text={shift.department} query={searchQuery} />
        </span>
      </div>

      {/* 3. Timings & Worked Duration Row */}
      <div className="flex items-start justify-between text-xs pt-2.5 border-t border-border/30 gap-2">
        <div className="flex items-center gap-1.5 font-mono font-bold text-foreground pt-0.5">
          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>{timingsDisplay}</span>
        </div>

        <div className="flex flex-col items-end gap-1 font-mono text-xs text-right shrink-0">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground font-medium">Worked</span>
            <span className="font-extrabold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
              {workedDuration}
            </span>
          </div>
          {overtimeMins > 0 && (
            <span className="text-[10px] font-extrabold text-amber-600 dark:text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-md border border-amber-500/20">
              OT +{Math.round((overtimeMins / 60) * 10) / 10}h
            </span>
          )}
        </div>
      </div>

      {/* 4. Mood / Notes Preview Row */}
      {(shift.mood || shift.notes?.trim()) && (
        <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
          {shift.mood && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-muted/40 border border-border/40 font-medium text-foreground text-[11px] shrink-0">
              {getMoodIcon(shift.mood)}
              <span>{getMoodLabel(shift.mood)}</span>
            </div>
          )}

          {shift.notes?.trim() && (
            <span className="text-xs text-muted-foreground/80 truncate italic">
              &quot;<HighlightText text={shift.notes} query={searchQuery} />&quot;
            </span>
          )}
        </div>
      )}

      {/* 5. Department Timeline Inline */}
      <DepartmentTimeline shift={shift} />

      {/* Contextual 3-Dots Dropdown Portal */}
      {menuPosition && (
        <Portal>
          <div
            fixed-backdrop="true"
            onClick={(e) => {
              e.stopPropagation();
              setMenuPosition(null);
            }}
            className="fixed inset-0 z-50 bg-black/10 backdrop-blur-2xs"
          />

          <div
            style={{
              position: "fixed",
              right: `${menuPosition.right}px`,
              ...(menuPosition.top !== undefined ? { top: `${menuPosition.top}px` } : {}),
              ...(menuPosition.bottom !== undefined ? { bottom: `${menuPosition.bottom}px` } : {}),
            }}
            className="z-51 w-44 bg-card/95 backdrop-blur-md rounded-2xl border border-border/80 shadow-2xl p-1 space-y-0.5 text-card-foreground select-none animate-in fade-in-0 zoom-in-95 duration-150"
          >
            {/* EDIT SHIFT: Only shown if shift is NOT completed */}
            {!isCompleted && onEditShift && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuPosition(null);
                  onEditShift(shift);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-foreground hover:bg-muted active:bg-muted/80 rounded-xl transition-colors cursor-pointer text-left"
              >
                <Edit3 className="h-3.5 w-3.5 text-primary shrink-0" />
                <span>Edit Shift</span>
              </button>
            )}

            {/* DELETE SHIFT */}
            {onDeleteShift && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setMenuPosition(null);
                  onDeleteShift(shift);
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-xs font-bold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 active:bg-rose-500/15 rounded-xl transition-colors cursor-pointer text-left"
              >
                <Trash2 className="h-3.5 w-3.5 text-rose-500 shrink-0" />
                <span>Delete Shift</span>
              </button>
            )}
          </div>
        </Portal>
      )}
    </div>
  );
}
