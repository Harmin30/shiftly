"use client";

import type { PersonalShift, LeaveEntry } from "@/lib/store/types";

export interface MonthSummaryProps {
  year: number;
  month: number;
  shifts: PersonalShift[];
  leaves: LeaveEntry[];
}

export function MonthSummary({ year, month, shifts, leaves }: MonthSummaryProps) {
  const monthPrefix = `${year}-${String(month + 1).padStart(2, "0")}`;

  const completedCount = shifts.filter(
    (s) => s.date.startsWith(monthPrefix) && s.status === "completed"
  ).length;

  const scheduledCount = shifts.filter(
    (s) => s.date.startsWith(monthPrefix) && (s.status === "upcoming" || s.status === "active")
  ).length;

  const leaveCount = leaves.filter(
    (l) => l.startDate.startsWith(monthPrefix) || l.endDate.startsWith(monthPrefix)
  ).length;

  return (
    <div className="flex items-center justify-around px-3 py-2 rounded-2xl bg-muted/40 border border-border/40 text-xs font-semibold text-foreground">
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-emerald-500" />
        <span suppressHydrationWarning>{completedCount} Completed</span>
      </div>
      <div className="h-3 w-px bg-border/60" />
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-sky-500" />
        <span suppressHydrationWarning>{scheduledCount} Scheduled</span>
      </div>
      <div className="h-3 w-px bg-border/60" />
      <div className="flex items-center gap-1.5">
        <span className="h-2 w-2 rounded-full bg-purple-500" />
        <span suppressHydrationWarning>{leaveCount} Leave</span>
      </div>
    </div>
  );
}
