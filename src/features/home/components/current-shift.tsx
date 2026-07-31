"use client";

import type { PersonalShift, ShiftMood } from "@/lib/store/types";
import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { Building2, Check } from "lucide-react";
import { StatusBadge } from "./status-badge";
import { ActionPanel } from "./action-panel";
import { calculateWorkedDurationString } from "../utils/time-utils";
import { getDepartmentTimeline } from "@/features/activity/utils/activity-utils";

const MOOD_MAP: Record<ShiftMood, { emoji: string; label: string }> = {
  great: { emoji: "😀", label: "Great Day" },
  good: { emoji: "😊", label: "Good Day" },
  normal: { emoji: "😐", label: "Normal Shift" },
  tough: { emoji: "😔", label: "Tough Day" },
  exhausting: { emoji: "😫", label: "Exhausting Shift" },
};

export interface CurrentShiftProps {
  shift: PersonalShift;
  onCheckIn?: () => void;
  onCheckOut?: () => void;
  onStartShift?: () => void;
  onEndShift?: () => void;
  onOpenMoodSheet?: () => void;
}

export function CurrentShift({
  shift,
  onCheckIn,
  onCheckOut,
  onStartShift,
  onEndShift,
  onOpenMoodSheet,
}: CurrentShiftProps) {
  const status = shift.status === "on_break" ? "active" : shift.status;

  const workedDuration = calculateWorkedDurationString(
    shift.actualStart || shift.scheduledStart,
    shift.actualEnd,
    0
  );

  const timeline = getDepartmentTimeline(shift);
  const hasMultipleSegments = timeline.length > 1;

  return (
    <div className="rounded-3xl border border-border/60 bg-card p-6 shadow-sm hover:shadow-md hover:border-border/80 transition-all duration-300 space-y-5 relative overflow-hidden">
      {/* Top Header */}
      <div className="flex items-center justify-between gap-2 border-b border-border/40 pb-4">
        <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
          Current Shift
        </span>
        <StatusBadge status={status === "missed" || status === "cancelled" ? "upcoming" : status} />
      </div>

      {/* Main Details */}
      <div className="space-y-4">
        {hasMultipleSegments ? (
          /* Multi-Segment Department Timeline */
          <div className="space-y-3">
            <div className="flex items-center justify-between border-b border-border/30 pb-2">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-semibold">
                <Building2 className="h-3.5 w-3.5 shrink-0 text-primary" />
                <span>{shift.hospital}</span>
              </div>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                Department Segments
              </span>
            </div>

            <div className="space-y-2 rounded-2xl bg-muted/20 border border-border/40 p-3.5">
              {timeline.map((seg, idx) => (
                <div key={seg.id} className="space-y-0.5">
                  {idx > 0 && <div className="border-t border-border/30 my-2" />}
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className={`text-sm font-bold ${seg.isCurrent ? "text-primary font-black" : "text-foreground/80"}`}>
                        {seg.department}
                      </span>
                      {seg.isCurrent && (
                        <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary flex items-center gap-1">
                          <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
                          Current
                        </span>
                      )}
                    </div>
                    <span className="text-xs font-mono font-bold text-foreground">
                      {seg.formattedDuration}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-muted-foreground flex items-center justify-between">
                    <span>{seg.startTime} → {seg.endTime}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          /* Single Department Layout */
          <div className="space-y-1">
            <Heading variant="h3" className="text-2xl font-bold tracking-tight text-foreground">
              {shift.department}
            </Heading>
            <div className="flex items-center gap-1.5 text-sm text-muted-foreground font-medium">
              <Building2 className="h-4 w-4 shrink-0 text-primary" />
              <span>{shift.hospital}</span>
            </div>
          </div>
        )}

        {/* Status-specific Timers */}
        {status === "active" && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center sm:text-left space-y-1 transition-all duration-200 hover:bg-amber-500/15 hover:border-amber-500/30">
            <Text variant="caption" className="text-[11px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
              Live Worked Duration
            </Text>
            <div className="text-4xl font-black font-mono tracking-tight text-foreground">
              {workedDuration}
            </div>
            <div className="flex items-center justify-center sm:justify-start gap-2 text-xs font-mono text-muted-foreground pt-0.5">
              <span>Check-In <strong>{shift.actualStart || "Started"}</strong></span>
            </div>
          </div>
        )}

        {status === "completed" && (
          <div className="space-y-4">
            <div className="p-4 rounded-2xl bg-muted/40 hover:bg-muted/60 border border-border/50 hover:border-border/80 flex items-center justify-between text-xs font-mono transition-all duration-200 shadow-2xs hover:shadow-xs">
              <div className="space-y-0.5">
                <Text variant="caption" muted className="text-[11px] uppercase tracking-wider">Shift Complete</Text>
                <Text variant="small" className="font-bold text-foreground">
                  {shift.actualStart || shift.scheduledStart} → {shift.actualEnd || shift.scheduledEnd}
                </Text>
              </div>
              <div className="text-right">
                <Text variant="caption" muted className="text-[11px] uppercase tracking-wider">Total Worked</Text>
                <Text variant="small" className="font-bold text-primary">
                  {workedDuration}
                </Text>
              </div>
            </div>

            {/* Shift Summary Card */}
            {shift.mood ? (
              <div className="rounded-2xl bg-muted/30 hover:bg-muted/50 border border-border/40 hover:border-border/70 p-4 space-y-3 transition-all duration-200 shadow-2xs hover:shadow-xs">
                <div className="flex items-center justify-between border-b border-border/30 pb-2.5">
                  <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                    <span>Shift Summary</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400 bg-emerald-500/10 px-2.5 py-0.5 rounded-full">
                    <Check className="h-3.5 w-3.5 stroke-[2.5]" /> Saved
                  </span>
                </div>

                {MOOD_MAP[shift.mood] && (
                  <div className="space-y-1 pt-0.5">
                    <Text variant="caption" muted className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Mood
                    </Text>
                    <div className="flex items-center gap-2.5 pt-0.5">
                      <span className="text-3xl leading-none">{MOOD_MAP[shift.mood].emoji}</span>
                      <span className="text-base font-bold text-foreground">{MOOD_MAP[shift.mood].label}</span>
                    </div>
                  </div>
                )}

                {shift.notes && shift.notes.trim().length > 0 && (
                  <div className="space-y-1 pt-1">
                    <Text variant="caption" muted className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Notes
                    </Text>
                    <p className="text-xs text-foreground/90 font-medium leading-relaxed bg-background/60 p-3 rounded-xl border border-border/30">
                      {shift.notes}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              onOpenMoodSheet && (
                <button
                  type="button"
                  onClick={onOpenMoodSheet}
                  className="w-full py-3.5 px-4 rounded-2xl border border-primary/20 bg-primary/5 hover:bg-primary/10 hover:border-primary/40 text-xs font-semibold text-foreground flex items-center justify-between transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-xs group"
                >
                  <span>Add shift mood & notes...</span>
                  <span className="text-primary font-bold group-hover:translate-x-0.5 transition-transform">Log Mood →</span>
                </button>
              )
            )}
          </div>
        )}

        {status === "upcoming" && (
          <div className="p-3.5 rounded-2xl bg-muted/40 border border-border/50 flex items-center justify-between text-xs font-mono">
            <span className="text-muted-foreground">{shift.shiftName || "Scheduled Shift"}</span>
            <span className="font-semibold text-foreground">
              {shift.scheduledStart} — {shift.scheduledEnd}
            </span>
          </div>
        )}

        {/* Action Panel */}
        <ActionPanel
          status={status === "missed" || status === "cancelled" ? "upcoming" : status}
          onCheckIn={onCheckIn}
          onCheckOut={onCheckOut}
          onStartShift={onStartShift}
          onEndShift={onEndShift}
        />
      </div>
    </div>
  );
}
