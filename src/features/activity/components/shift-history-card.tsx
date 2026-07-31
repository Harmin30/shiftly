"use client";

import type { PersonalShift, ShiftMood } from "@/lib/store/types";
import { Building2, Stethoscope, Clock, Smile, Meh, Frown, FileText } from "lucide-react";
import { StatusBadge, type StatusBadgeProps } from "@/features/home/components";
import { calculateWorkedDurationString } from "@/features/home/utils/time-utils";
import { getDepartmentPills } from "@/features/activity/utils/activity-utils";

export interface ShiftHistoryCardProps {
  shift: PersonalShift;
  onClick: (shift: PersonalShift) => void;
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
      return "Good Day";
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
  const dateObj = new Date(shift.date + "T00:00:00");
  const formattedDate = isNaN(dateObj.getTime())
    ? shift.date
    : new Intl.DateTimeFormat("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
      }).format(dateObj);

  const workedDuration = shift.actualStart
    ? calculateWorkedDurationString(shift.actualStart, shift.actualEnd, shift.breakMinutes || 0)
    : "8h";

  const timingsDisplay = shift.actualStart && shift.actualEnd
    ? `${shift.actualStart} → ${shift.actualEnd}`
    : `${shift.scheduledStart} → ${shift.scheduledEnd}`;

  const deptPills = getDepartmentPills(shift);
  const isMultiSegment = deptPills.length > 1;

  return (
    <button
      type="button"
      onClick={() => onClick(shift)}
      className="w-full text-left p-4 rounded-2xl bg-card border border-border/60 hover:border-primary/40 shadow-2xs hover:shadow-xs transition-all space-y-2.5 cursor-pointer group active:scale-[0.99]"
    >
      {/* Top Row: Shift Name & Status */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-lg">
            {formattedDate}
          </span>
          <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors">
            {shift.shiftName || `${shift.shiftType.charAt(0).toUpperCase() + shift.shiftType.slice(1)} Shift`}
          </h4>
        </div>

        <StatusBadge status={(shift.status === "on_break" ? "on_break" : shift.status) as StatusBadgeProps["status"]} />
      </div>

      {/* Timings */}
      <div className="flex items-center gap-1.5 text-xs font-mono font-bold text-foreground">
        <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
        <span>{timingsDisplay}</span>
      </div>

      {/* Location: Hospital & Department Pills or Single Department */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1 text-xs text-muted-foreground font-semibold">
          <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
          <span>{shift.hospital}</span>
        </div>

        {isMultiSegment ? (
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
            {deptPills.map((pill, idx) => (
              <div key={pill.department} className="flex items-center gap-1.5">
                {idx > 0 && <span className="text-muted-foreground/60 text-[11px]">→</span>}
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-lg bg-primary/10 text-primary border border-primary/20 inline-flex items-center gap-1">
                  <span>{pill.department}</span>
                  <span className="text-[10px] font-mono text-primary/80">({pill.hoursLabel})</span>
                </span>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex items-center gap-1 text-xs text-muted-foreground font-semibold">
            <Stethoscope className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
            <span>{shift.department}</span>
          </div>
        )}
      </div>

      {/* Bottom Row: Worked Duration & Optional Mood */}
      <div className="flex items-center justify-between pt-1 border-t border-border/40 text-xs">
        <span className="font-mono font-bold text-foreground bg-muted/40 px-2 py-0.5 rounded-md">
          Worked {workedDuration}
        </span>

        {shift.mood && (
          <div className="flex items-center gap-1 text-muted-foreground font-semibold">
            {getMoodIcon(shift.mood)}
            <span>{getMoodLabel(shift.mood)}</span>
          </div>
        )}
      </div>

      {/* Optional Single-Line Notes Preview (Hidden completely if empty) */}
      {shift.notes?.trim() && (
        <div className="flex items-center gap-1.5 pt-0.5 text-[11px] text-muted-foreground line-clamp-1">
          <FileText className="h-3 w-3 text-primary shrink-0" />
          <span className="truncate italic">&quot;{shift.notes}&quot;</span>
        </div>
      )}
    </button>
  );
}
