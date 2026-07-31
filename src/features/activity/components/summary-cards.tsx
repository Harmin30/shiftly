"use client";

import { Clock, CalendarCheck, Calendar } from "lucide-react";

export interface SummaryCardsProps {
  workedThisMonth: string;
  completedShifts: number;
  workingDays: number;
}

export function SummaryCards({ workedThisMonth, completedShifts, workingDays }: SummaryCardsProps) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {/* 1. Worked This Month */}
      <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1.5 hover:border-primary/30 transition-all">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[10px] font-bold uppercase tracking-wider">Worked This Month</span>
          <Clock className="h-4 w-4 text-primary shrink-0" />
        </div>
        <div>
          <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
            {workedThisMonth}
          </span>
          <span className="text-[11px] font-semibold text-muted-foreground block pt-0.5">
            Total Hours Logged
          </span>
        </div>
      </div>

      {/* 2. Completed Shifts */}
      <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1.5 hover:border-primary/30 transition-all">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[10px] font-bold uppercase tracking-wider">Completed Shifts</span>
          <CalendarCheck className="h-4 w-4 text-primary shrink-0" />
        </div>
        <div>
          <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
            {completedShifts}
          </span>
          <span className="text-[11px] font-semibold text-muted-foreground block pt-0.5">
            {completedShifts === 1 ? "Shift Completed" : "Shifts Completed"}
          </span>
        </div>
      </div>

      {/* 3. Working Days */}
      <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1.5 hover:border-primary/30 transition-all">
        <div className="flex items-center justify-between text-muted-foreground">
          <span className="text-[10px] font-bold uppercase tracking-wider">Working Days</span>
          <Calendar className="h-4 w-4 text-primary shrink-0" />
        </div>
        <div>
          <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
            {workingDays}
          </span>
          <span className="text-[11px] font-semibold text-muted-foreground block pt-0.5">
            {workingDays === 1 ? "Unique Working Date" : "Unique Working Dates"}
          </span>
        </div>
      </div>
    </div>
  );
}
