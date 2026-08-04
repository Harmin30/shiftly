"use client";

import type { PersonalShift, ShiftMood } from "@/lib/store/types";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faClock,
  faHospital,
  faCircleCheck,
  faFaceSmile,
  faFaceMeh,
  faFaceFrown,
  faStethoscope,
} from "@fortawesome/free-solid-svg-icons";
import { computeShiftAnalytics } from "@/features/activity/utils/activity-utils";

export interface ShiftHistoryCardProps {
  shift: PersonalShift;
  onClick: (shift: PersonalShift) => void;
}

function getMoodIcon(mood?: ShiftMood) {
  switch (mood) {
    case "great":
    case "good":
      return <FontAwesomeIcon icon={faFaceSmile} className="text-emerald-500 text-xs shrink-0" />;
    case "normal":
      return <FontAwesomeIcon icon={faFaceMeh} className="text-amber-500 text-xs shrink-0" />;
    case "tough":
    case "exhausting":
      return <FontAwesomeIcon icon={faFaceFrown} className="text-rose-500 text-xs shrink-0" />;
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

  return (
    <button
      type="button"
      onClick={() => onClick(shift)}
      className="w-full text-left p-3.5 sm:p-4 rounded-2xl bg-card border border-border/50 hover:border-primary/40 shadow-2xs hover:shadow-xs transition-all space-y-2 cursor-pointer group active:scale-[0.99] min-h-[44px]"
    >
      {/* Top Row: Title + Status + Date Chip */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 pr-2">
          <h4 className="text-sm font-bold text-foreground group-hover:text-primary transition-colors truncate">
            {shift.shiftName || `${shiftTypeLabel} Shift`}
          </h4>
          <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 shrink-0 flex items-center gap-1">
            <FontAwesomeIcon icon={faCircleCheck} className="text-[10px]" />
            <span className="capitalize">{shift.status === "on_break" ? "On Break" : shift.status}</span>
          </span>
        </div>

        <span className="text-[11px] font-medium text-muted-foreground bg-muted/40 px-2.5 py-0.5 rounded-full shrink-0 border border-border/30">
          {formattedDate}
        </span>
      </div>

      {/* Timings & Worked Duration */}
      <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
        <div className="flex items-center gap-1.5 font-mono font-medium">
          <FontAwesomeIcon icon={faClock} className="text-primary text-xs shrink-0" />
          <span className="font-bold text-foreground">{timingsDisplay}</span>
        </div>
        <div className="flex items-center gap-1 font-mono">
          <span className="text-[11px]">Worked</span>
          <strong className="text-foreground font-bold">{workedDuration}</strong>
        </div>
      </div>

      {/* Location: Hospital & Department (Compact Dot Separator) */}
      <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
        <div className="flex items-center gap-1.5 font-medium truncate pr-2">
          <FontAwesomeIcon icon={faHospital} className="text-primary text-xs shrink-0" />
          <span className="font-bold text-foreground">{shift.hospital}</span>
          <span>•</span>
          <FontAwesomeIcon icon={faStethoscope} className="text-muted-foreground text-[10px] shrink-0" />
          <span>{shift.department}</span>
        </div>

        {overtimeMins > 0 && (
          <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 shrink-0">
            +{Math.round((overtimeMins / 60) * 10) / 10}h OT
          </span>
        )}
      </div>

      {/* Bottom Row: Mood / Notes Preview (No redundant View Details button) */}
      {(shift.mood || shift.notes?.trim()) && (
        <div className="flex items-center justify-between pt-1.5 border-t border-border/30 text-xs">
          <div className="truncate pr-2">
            {shift.mood ? (
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                {getMoodIcon(shift.mood)}
                <span>{getMoodLabel(shift.mood)}</span>
              </span>
            ) : shift.notes?.trim() ? (
              <span className="text-xs text-muted-foreground truncate italic">
                &quot;{shift.notes}&quot;
              </span>
            ) : null}
          </div>
        </div>
      )}
    </button>
  );
}
