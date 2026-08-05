"use client";

import type { PersonalShift, LeaveEntry } from "@/lib/store/types";
import { formatHumanDurationFromSeconds } from "@/features/home/utils/time-utils";
import { ShiftTimingEngine } from "@/features/shifts/utils/shift-timing-engine";
import { CheckCircle2, Clock, Palmtree } from "lucide-react";

export interface DaySummaryProps {
  dateString: string;
  shifts: PersonalShift[];
  leave?: LeaveEntry;
}

export function DaySummary({ dateString, shifts, leave }: DaySummaryProps) {
  const dateObj = new Date(dateString + "T00:00:00");
  const isValidDate = !isNaN(dateObj.getTime());

  const weekdayLabel = isValidDate
    ? new Intl.DateTimeFormat("en-GB", { weekday: "long" }).format(dateObj)
    : dateString;

  const fullDateLabel = isValidDate
    ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric" }).format(dateObj)
    : "";

  const totalShifts = shifts.length;
  
  // Total worked/scheduled seconds
  const totalSeconds = shifts.reduce(
    (acc, s) => acc + ShiftTimingEngine.getWorkedDurationSeconds(s),
    0
  );
  const formattedTime = formatHumanDurationFromSeconds(totalSeconds);

  // Departments count
  const depts = new Set<string>();
  shifts.forEach((s) => {
    if (s.department) depts.add(s.department);
  });
  const deptCount = depts.size;

  // Status counts
  const activeCount = shifts.filter((s) => s.status === "active" || s.status === "on_break").length;
  const completedCount = shifts.filter((s) => s.status === "completed").length;
  const upcomingCount = shifts.filter((s) => s.status === "upcoming").length;

  return (
    <div className="py-3 px-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-2.5">
      {/* 1. Date Header */}
      <div className="flex items-baseline justify-between">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-foreground tracking-tight leading-tight">
            {weekdayLabel}
          </h2>
          <p className="text-[11px] font-semibold text-muted-foreground">{fullDateLabel}</p>
        </div>

        {leave && (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-300 border border-purple-500/20 text-[11px] font-extrabold font-mono">
            <Palmtree className="h-3 w-3 text-purple-500 shrink-0" />
            <span>On Leave ({leave.leaveType})</span>
          </span>
        )}
      </div>

      {totalShifts > 0 && (
        <>
          {/* Divider Line */}
          <div className="h-px bg-border/40" />

          {/* 2. Key Metrics Bar */}
          <div className="flex items-center gap-2 text-xs font-mono font-bold text-muted-foreground flex-wrap">
            <span className="text-foreground">{totalShifts} {totalShifts === 1 ? "Shift" : "Shifts"}</span>
            <span>·</span>
            <span className="text-primary font-black">{formattedTime} Scheduled</span>
            {deptCount > 0 && (
              <>
                <span>·</span>
                <span>{deptCount} {deptCount === 1 ? "Department" : "Departments"}</span>
              </>
            )}
          </div>

          {/* Divider Line */}
          <div className="h-px bg-border/40" />

          {/* 3. Status Counters */}
          <div className="flex items-center gap-3.5 text-xs font-semibold flex-wrap">
            {activeCount > 0 && (
              <div className="flex items-center gap-1.5 text-emerald-600 dark:text-emerald-400 font-bold">
                <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>{activeCount} Active</span>
              </div>
            )}

            {completedCount > 0 && (
              <div className="flex items-center gap-1.5 text-foreground font-medium">
                <CheckCircle2 className="h-3.5 w-3.5 text-emerald-500" />
                <span>{completedCount} Completed</span>
              </div>
            )}

            {upcomingCount > 0 && (
              <div className="flex items-center gap-1.5 text-blue-600 dark:text-blue-400 font-medium">
                <Clock className="h-3.5 w-3.5 text-blue-500" />
                <span>{upcomingCount} Upcoming</span>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
