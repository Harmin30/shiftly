"use client";

import type { PersonalShift, ShiftMood } from "@/lib/store/types";
import { BottomSheet } from "@/components/ui/bottom-sheet";
import { StatusBadge } from "@/features/home/components/status-badge";
import { DepartmentTimeline } from "@/features/shifts/components/department-timeline";
import { computeShiftAnalytics } from "@/features/activity/utils/activity-utils";
import {
  Building2,
  Clock,
  Calendar,
  Smile,
  Meh,
  Frown,
  MapPin,
  FileText,
  Paperclip,
  UserCheck,
  Coffee,
} from "lucide-react";

export interface ShiftDetailsBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  shift?: PersonalShift | null;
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
      return "Logged";
  }
}

export function ShiftDetailsBottomSheet({
  isOpen,
  onClose,
  shift,
}: ShiftDetailsBottomSheetProps) {
  if (!shift) return null;

  const analytics = computeShiftAnalytics(shift);
  const workedDuration = analytics.workedTimeFormatted;
  const timingsDisplay = analytics.timingsDisplay;
  const overtimeMins = analytics.overtimeMinutes;

  const dateObj = new Date(shift.date + "T00:00:00");
  const fullFormattedDate = isNaN(dateObj.getTime())
    ? shift.dateLabel || shift.date
    : new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(dateObj);

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} showCloseButton={true}>
      <div className="space-y-5 pb-6 pt-1">
        {/* 1. Header Overview Bar */}
        <div className="space-y-1.5 border-b border-border/40 pb-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-xl font-black tracking-tight text-foreground leading-tight">
              {shift.shiftName || `${shift.department} Shift`}
            </h3>
            <StatusBadge status={shift.status} size="sm" />
          </div>

          <div className="flex items-center gap-1.5 text-xs text-primary font-bold font-mono">
            <Calendar className="h-3.5 w-3.5 shrink-0" />
            <span>{fullFormattedDate}</span>
          </div>
        </div>

        {/* 2. Section: Location & Specialty */}
        <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-2.5 shadow-2xs">
          <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
            Location & Specialty
          </h4>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs">
              <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                <Building2 className="h-4 w-4 text-primary shrink-0" />
                <span>Hospital</span>
              </span>
              <span className="font-bold text-foreground">{shift.hospital}</span>
            </div>

            <div className="flex items-center justify-between text-xs border-t border-border/30 pt-2">
              <span className="text-muted-foreground font-medium">Department / Specialty</span>
              <span className="font-bold text-primary">{shift.department}</span>
            </div>
          </div>
        </div>

        {/* 3. Section: Timing & Duration */}
        <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-3 shadow-2xs">
          <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
            <span>Shift Timings & Worked Hours</span>
            <Clock className="h-3.5 w-3.5 text-primary" />
          </h4>

          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-xl bg-muted/30 border border-border/40 space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">Timings</span>
              <span className="text-sm font-bold font-mono text-foreground block">{timingsDisplay}</span>
            </div>

            <div className="p-3 rounded-xl bg-primary/10 border border-primary/20 space-y-1">
              <span className="text-[10px] font-bold text-primary uppercase block">Worked Duration</span>
              <span className="text-sm font-black font-mono text-primary block">{workedDuration}</span>
            </div>
          </div>

          <div className="space-y-2 pt-1 text-xs">
            {shift.scheduledStart && shift.scheduledEnd && (
              <div className="flex items-center justify-between py-1 border-b border-border/30">
                <span className="text-muted-foreground font-medium">Scheduled Hours</span>
                <span className="font-mono text-foreground font-bold">
                  {shift.scheduledStart} → {shift.scheduledEnd}
                </span>
              </div>
            )}

            {shift.breakMinutes !== undefined && shift.breakMinutes > 0 && (
              <div className="flex items-center justify-between py-1 border-b border-border/30">
                <span className="text-muted-foreground font-medium flex items-center gap-1.5">
                  <Coffee className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                  <span>Break Deducted</span>
                </span>
                <span className="font-mono text-foreground font-bold">{shift.breakMinutes} min</span>
              </div>
            )}

            {overtimeMins > 0 && (
              <div className="flex items-center justify-between py-1 border-b border-border/30">
                <span className="text-muted-foreground font-medium">Overtime Logged</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">
                  +{Math.round((overtimeMins / 60) * 10) / 10} hours
                </span>
              </div>
            )}
          </div>
        </div>

        {/* 4. Section: Shared Department Timeline (Expanded by Default inside Detail Sheet) */}
        <DepartmentTimeline shift={shift} defaultExpanded={true} />

        {/* 5. Section: Mood & Reflection Notes */}
        {(shift.mood || shift.notes?.trim()) && (
          <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-2.5 shadow-2xs">
            <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground flex items-center justify-between">
              <span>Mood & Shift Reflection</span>
              <FileText className="h-3.5 w-3.5 text-primary" />
            </h4>

            {shift.mood && (
              <div className="flex items-center gap-2 p-2.5 rounded-xl bg-muted/30 border border-border/40 text-xs font-semibold text-foreground">
                {getMoodIcon(shift.mood)}
                <span>{getMoodLabel(shift.mood)}</span>
              </div>
            )}

            {shift.notes?.trim() && (
              <div className="p-3 rounded-xl bg-muted/20 border border-border/30 text-xs text-foreground italic leading-relaxed">
                &quot;{shift.notes}&quot;
              </div>
            )}
          </div>
        )}

        {/* 6. Section: Future Scalability Placeholders (GPS Verification, Clock Events, Attachments) */}
        <div className="p-4 rounded-2xl bg-muted/20 border border-border/40 space-y-2">
          <h4 className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/80">
            System & Verification Records
          </h4>

          <div className="grid grid-cols-3 gap-2 text-center text-[11px] font-medium text-muted-foreground/70">
            <div className="p-2 rounded-xl bg-muted/40 border border-border/30 flex flex-col items-center gap-1">
              <MapPin className="h-3.5 w-3.5 text-muted-foreground/60" />
              <span>GPS Verification</span>
            </div>

            <div className="p-2 rounded-xl bg-muted/40 border border-border/30 flex flex-col items-center gap-1">
              <UserCheck className="h-3.5 w-3.5 text-muted-foreground/60" />
              <span>Supervisor Log</span>
            </div>

            <div className="p-2 rounded-xl bg-muted/40 border border-border/30 flex flex-col items-center gap-1">
              <Paperclip className="h-3.5 w-3.5 text-muted-foreground/60" />
              <span>Attachments</span>
            </div>
          </div>
        </div>
      </div>
    </BottomSheet>
  );
}
