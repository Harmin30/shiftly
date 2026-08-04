"use client";

import { Sparkles, TrendingUp, Award, Building2 } from "lucide-react";
import type { PeriodAnalytics } from "../utils/activity-utils";

export interface PersonalInsightsCardProps {
  analytics: PeriodAnalytics;
}

export function PersonalInsightsCard({ analytics }: PersonalInsightsCardProps) {
  if (analytics.completedShifts === 0) return null;

  const topDept = analytics.departmentBreakdown[0];
  const hasTopDept = topDept && topDept.percentage > 0;
  const hasLongestShift = analytics.longestShiftMinutes > 0;

  return (
    <div className="p-5 rounded-3xl bg-gradient-to-br from-primary/10 via-primary/5 to-transparent border border-primary/20 space-y-3 shadow-2xs">
      <div className="flex items-center gap-2">
        <div className="h-6 w-6 rounded-lg bg-primary/15 flex items-center justify-center text-primary">
          <Sparkles className="h-3.5 w-3.5" />
        </div>
        <h3 className="text-xs font-bold uppercase tracking-wider text-primary">
          Work Insights Summary
        </h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-1">
        {/* Insight 1: Top Department */}
        {hasTopDept && (
          <div className="p-3 rounded-2xl bg-background/80 border border-border/50 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Primary Department</span>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-snug">
              You spent <strong className="text-foreground font-bold">{topDept.percentage}%</strong> of your time in{" "}
              <strong className="text-primary font-bold">{topDept.department}</strong> ({topDept.formattedTime}).
            </p>
          </div>
        )}

        {/* Insight 2: Longest Shift */}
        {hasLongestShift && (
          <div className="p-3 rounded-2xl bg-background/80 border border-border/50 space-y-1">
            <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
              <Award className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
              <span>Longest Shift</span>
            </div>
            <p className="text-xs text-muted-foreground font-medium leading-snug">
              Completed <strong className="text-emerald-600 dark:text-emerald-400 font-bold">{analytics.longestShiftTimeFormatted}</strong>
              {analytics.longestShiftDate ? (
                <> on <strong className="text-foreground font-bold">{analytics.longestShiftDate}</strong></>
              ) : null}.
            </p>
          </div>
        )}

        {/* Insight 3: Average Shift Pace */}
        <div className="p-3 rounded-2xl bg-background/80 border border-border/50 space-y-1">
          <div className="flex items-center gap-1.5 text-xs font-bold text-foreground">
            <TrendingUp className="h-3.5 w-3.5 text-blue-500 shrink-0" />
            <span>Average Shift Pace</span>
          </div>
          <p className="text-xs text-muted-foreground font-medium leading-snug">
            Averaged <strong className="text-foreground font-bold">{analytics.avgShiftTimeFormatted}</strong> per shift across{" "}
            <strong className="text-primary font-bold">{analytics.completedShifts}</strong> completed {analytics.completedShifts === 1 ? "shift" : "shifts"}.
          </p>
        </div>
      </div>
    </div>
  );
}
