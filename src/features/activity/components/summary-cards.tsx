"use client";

import { Clock, Calendar, CheckCircle2 } from "lucide-react";
import type { SummaryMetric } from "../utils/activity-utils";

export interface SummaryCardsProps {
  today: SummaryMetric;
  week: SummaryMetric;
  month: SummaryMetric;
  totalCompleted: number;
}

export function SummaryCards({ today, week, month, totalCompleted }: SummaryCardsProps) {
  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        {/* TODAY */}
        <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1.5 hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-3xl font-black font-mono text-foreground tracking-tight">
              {today.formattedTime}
            </span>
            <Clock className="h-4 w-4 text-primary shrink-0" />
          </div>
          <div>
            <span className="text-xs font-bold text-foreground block">
              Today&apos;s Work
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground block pt-0.5">
              {today.shiftCount} {today.shiftCount === 1 ? "Completed Shift" : "Completed Shifts"}
            </span>
          </div>
        </div>

        {/* THIS WEEK */}
        <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1.5 hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-3xl font-black font-mono text-foreground tracking-tight">
              {week.formattedTime}
            </span>
            <Calendar className="h-4 w-4 text-primary shrink-0" />
          </div>
          <div>
            <span className="text-xs font-bold text-foreground block">
              Weekly Hours
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground block pt-0.5">
              {week.shiftCount} {week.shiftCount === 1 ? "Completed Shift" : "Completed Shifts"}
            </span>
          </div>
        </div>

        {/* THIS MONTH */}
        <div className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-1.5 hover:border-primary/30 transition-all">
          <div className="flex items-center justify-between">
            <span className="text-3xl font-black font-mono text-foreground tracking-tight">
              {month.formattedTime}
            </span>
            <CheckCircle2 className="h-4 w-4 text-primary shrink-0" />
          </div>
          <div>
            <span className="text-xs font-bold text-foreground block">
              Monthly Hours
            </span>
            <span className="text-[11px] font-semibold text-muted-foreground block pt-0.5">
              {month.shiftCount} {month.shiftCount === 1 ? "Completed Shift" : "Completed Shifts"}
            </span>
          </div>
        </div>
      </div>

      {/* Subtext: Total Completed Shifts Count */}
      <div className="flex items-center gap-2 px-1 text-xs font-bold text-muted-foreground">
        <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500" />
        <span>{totalCompleted} Shifts Completed Total</span>
      </div>
    </div>
  );
}
