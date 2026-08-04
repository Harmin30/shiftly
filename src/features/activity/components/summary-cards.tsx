"use client";

import { Clock, CalendarCheck, Calendar } from "lucide-react";

export interface SummaryCardsProps {
  workedThisMonth: string;
  completedShifts: number;
  workingDays: number;
}

export function SummaryCards({
  workedThisMonth,
  completedShifts,
  workingDays,
}: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {/* 1. Worked Hours */}
      <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-2 hover:border-primary/30 transition-all">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Worked Hours
          </span>
          <div className="h-7 w-7 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
            <Clock className="h-4 w-4 shrink-0" />
          </div>
        </div>
        <div className="space-y-0.5">
          <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
            {workedThisMonth}
          </span>
          <span className="text-xs font-medium text-muted-foreground block leading-snug">
            Total time worked this month.
          </span>
        </div>
      </div>

      {/* 2. Completed Shifts */}
      <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-2 hover:border-primary/30 transition-all">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Completed Shifts
          </span>
          <div className="h-7 w-7 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
            <CalendarCheck className="h-4 w-4 shrink-0" />
          </div>
        </div>
        <div className="space-y-0.5">
          <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
            {completedShifts}
          </span>
          <span className="text-xs font-medium text-muted-foreground block leading-snug">
            {completedShifts === 1 ? "1 shift finished successfully." : `${completedShifts} shifts finished successfully.`}
          </span>
        </div>
      </div>

      {/* 3. Working Days & Pace */}
      <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-2 hover:border-primary/30 transition-all">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
            Working Days
          </span>
          <div className="h-7 w-7 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
            <Calendar className="h-4 w-4 shrink-0" />
          </div>
        </div>
        <div className="space-y-0.5">
          <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
            {workingDays}
          </span>
          <span className="text-xs font-medium text-muted-foreground block leading-snug">
            {workingDays === 1 ? "Logged across 1 unique date." : `Logged across ${workingDays} unique dates.`}
          </span>
        </div>
      </div>
    </div>
  );
}
