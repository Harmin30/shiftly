"use client";

import type { PersonalShift, ShiftMood } from "@/lib/store/types";
import { Building2, Clock, Smile, Meh, Frown } from "lucide-react";
import { computeShiftAnalytics } from "@/features/activity/utils/activity-utils";
import { StatusBadge } from "@/features/home/components/status-badge";
import { DepartmentTimeline } from "@/features/shifts/components/department-timeline";

export interface ShiftHistoryCardProps {
  shift: PersonalShift;
  onClick?: (shift: PersonalShift) => void;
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

export function ShiftHistoryCard({ shift, onClick }: ShiftHistoryCardProps) {
  const analytics = computeShiftAnalytics(shift);
  const dateObj = new Date(shift.date + "T00:00:00");
  const formattedDate = isNaN(dateObj.getTime())
    ? shift.date
    : new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(dateObj);

  const workedDuration = analytics.workedTimeFormatted;
  const timingsDisplay = analytics.timingsDisplay;
  const overtimeMins = analytics.overtimeMinutes;

  const shiftTypeLabel = shift.shiftType
    ? shift.shiftType.charAt(0).toUpperCase() + shift.shiftType.slice(1)
    : "Custom";

  const shiftTitle = shift.shiftName || `${shiftTypeLabel} Shift`;

  return (
    <div
      onClick={() => onClick?.(shift)}
      className="w-full p-4 sm:p-5 rounded-3xl bg-card border border-border/60 hover:border-primary/40 shadow-2xs transition-all space-y-3 select-none"
    >
      {/* 1. Top Row: Title + Status Badge (No 3 dots menu) */}
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <h4 className="text-sm sm:text-base font-bold text-foreground truncate tracking-tight">
            {shiftTitle}
          </h4>
          <div className="shrink-0">
            <StatusBadge status={shift.status} size="sm" />
          </div>
        </div>
      </div>

      {/* 2. Subtitle Row: Hospital Name & Date Chip */}
      <div className="flex items-center justify-between text-xs text-muted-foreground gap-2">
        <div className="flex items-center gap-1.5 font-medium truncate min-w-0">
          <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
          <span className="font-semibold text-foreground truncate">{shift.hospital}</span>
          <span className="text-muted-foreground/60">•</span>
          <span className="truncate">{shift.department}</span>
        </div>

        <span className="text-[11px] font-mono font-medium text-muted-foreground bg-muted/40 px-2.5 py-0.5 rounded-full shrink-0 border border-border/30">
          {formattedDate}
        </span>
      </div>

      {/* 3. Timings & Worked Duration Row */}
      <div className="flex items-center justify-between text-xs pt-1 border-t border-border/30">
        <div className="flex items-center gap-1.5 font-mono font-bold text-foreground">
          <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>{timingsDisplay}</span>
        </div>

        <div className="flex items-center gap-1.5 font-mono text-xs">
          <span className="text-muted-foreground font-semibold">Worked</span>
          <span className="font-extrabold text-primary bg-primary/10 px-2 py-0.5 rounded-md border border-primary/20">
            {workedDuration}
          </span>
          {overtimeMins > 0 && (
            <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400">
              (+{Math.round((overtimeMins / 60) * 10) / 10}h OT)
            </span>
          )}
        </div>
      </div>

      {/* 4. Mood & Notes Row */}
      {(shift.mood || shift.notes?.trim()) && (
        <div className="flex items-center gap-2 pt-1 text-xs text-muted-foreground">
          {shift.mood && (
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-muted/30 border border-border/40 font-medium text-foreground shrink-0">
              {getMoodIcon(shift.mood)}
              <span>{getMoodLabel(shift.mood)}</span>
            </div>
          )}

          {shift.notes?.trim() && (
            <span className="text-xs text-muted-foreground/80 truncate italic">
              &quot;{shift.notes}&quot;
            </span>
          )}
        </div>
      )}

      {/* 5. Department Timeline Inline */}
      <DepartmentTimeline shift={shift} />
    </div>
  );
}
