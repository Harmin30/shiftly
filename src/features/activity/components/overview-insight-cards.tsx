"use client";

import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCalendarCheck,
  faClock,
  faBuilding,
  faAward,
  faArrowRight,
} from "@fortawesome/free-solid-svg-icons";
import type { PeriodAnalytics } from "../utils/activity-utils";

export interface OverviewInsightCardsProps {
  analytics: PeriodAnalytics;
  onOpenShiftHistory: () => void;
  onOpenWorkHours: () => void;
  onOpenDepartments: () => void;
  onOpenPerformance: () => void;
}

export function OverviewInsightCards({
  analytics,
  onOpenShiftHistory,
  onOpenWorkHours,
  onOpenDepartments,
  onOpenPerformance,
}: OverviewInsightCardsProps) {
  const topDept = analytics.departmentBreakdown[0];
  const totalShifts = analytics.completedShifts;

  // Latest shift calculation
  const latestShift = analytics.historyShifts.length > 0
    ? [...analytics.historyShifts].sort((a, b) => b.date.localeCompare(a.date))[0]
    : undefined;

  const latestShiftLabel = latestShift
    ? `${latestShift.date} · ${latestShift.department}`
    : "No shifts logged";

  const workingDays = analytics.workingDays || 1;
  const avgDailyHours = (analytics.totalWorkedMinutes / (60 * workingDays)).toFixed(1);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
      {/* Card 1 – Completed Shifts */}
      <button
        type="button"
        onClick={onOpenShiftHistory}
        className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs hover:border-primary/50 hover:shadow-xs transition-all space-y-3 text-left cursor-pointer group flex flex-col justify-between"
      >
        <div className="space-y-2 w-full">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Completed Shifts
            </span>
            <div className="h-7 w-7 rounded-xl bg-emerald-500/10 flex items-center justify-center text-emerald-500 group-hover:scale-110 transition-transform">
              <FontAwesomeIcon icon={faCalendarCheck} className="text-sm shrink-0" />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
              {totalShifts}
            </span>
            <span className="text-xs font-medium text-muted-foreground block truncate">
              Latest: <strong className="text-foreground font-semibold">{latestShiftLabel}</strong>
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-border/40 w-full flex items-center justify-between text-xs font-bold text-emerald-600 dark:text-emerald-400 group-hover:underline">
          <span>View Shift History</span>
          <FontAwesomeIcon icon={faArrowRight} className="text-xs group-hover:translate-x-1 transition-transform" />
        </div>
      </button>

      {/* Card 2 – Hours Worked */}
      <button
        type="button"
        onClick={onOpenWorkHours}
        className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs hover:border-primary/50 hover:shadow-xs transition-all space-y-3 text-left cursor-pointer group flex flex-col justify-between"
      >
        <div className="space-y-2 w-full">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Hours Worked
            </span>
            <div className="h-7 w-7 rounded-xl bg-primary/10 flex items-center justify-center text-primary group-hover:scale-110 transition-transform">
              <FontAwesomeIcon icon={faClock} className="text-sm shrink-0" />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
              {analytics.totalWorkedTimeFormatted}
            </span>
            <span className="text-xs font-medium text-muted-foreground block truncate">
              Avg: <strong className="text-foreground font-semibold">{avgDailyHours}h / day</strong> · <strong className="text-amber-600 dark:text-amber-400 font-semibold">{analytics.overtimeHours}h OT</strong>
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-border/40 w-full flex items-center justify-between text-xs font-bold text-primary group-hover:underline">
          <span>View Work Hours</span>
          <FontAwesomeIcon icon={faArrowRight} className="text-xs group-hover:translate-x-1 transition-transform" />
        </div>
      </button>

      {/* Card 3 – Departments */}
      <button
        type="button"
        onClick={onOpenDepartments}
        className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs hover:border-primary/50 hover:shadow-xs transition-all space-y-3 text-left cursor-pointer group flex flex-col justify-between"
      >
        <div className="space-y-2 w-full">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Departments
            </span>
            <div className="h-7 w-7 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500 group-hover:scale-110 transition-transform">
              <FontAwesomeIcon icon={faBuilding} className="text-sm shrink-0" />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-3xl font-black font-mono text-foreground block tracking-tight">
              {analytics.departmentBreakdown.length}
            </span>
            <span className="text-xs font-medium text-muted-foreground block truncate">
              Top: <strong className="text-foreground font-semibold">{topDept ? topDept.department : "None"}</strong> ({topDept ? topDept.percentage : 0}%)
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-border/40 w-full flex items-center justify-between text-xs font-bold text-blue-600 dark:text-blue-400 group-hover:underline">
          <span>View Department Insights</span>
          <FontAwesomeIcon icon={faArrowRight} className="text-xs group-hover:translate-x-1 transition-transform" />
        </div>
      </button>

      {/* Card 4 – Performance */}
      <button
        type="button"
        onClick={onOpenPerformance}
        className="p-4 rounded-3xl bg-card border border-border/60 shadow-2xs hover:border-primary/50 hover:shadow-xs transition-all space-y-3 text-left cursor-pointer group flex flex-col justify-between"
      >
        <div className="space-y-2 w-full">
          <div className="flex items-center justify-between text-muted-foreground">
            <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
              Performance
            </span>
            <div className="h-7 w-7 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500 group-hover:scale-110 transition-transform">
              <FontAwesomeIcon icon={faAward} className="text-sm shrink-0" />
            </div>
          </div>
          <div className="space-y-1">
            <span className="text-3xl font-black font-mono text-foreground block tracking-tight truncate">
              {analytics.longestShiftTimeFormatted}
            </span>
            <span className="text-xs font-medium text-muted-foreground block truncate">
              Longest: <strong className="text-foreground font-semibold">{analytics.longestShiftDate || "N/A"}</strong>
            </span>
          </div>
        </div>

        <div className="pt-2 border-t border-border/40 w-full flex items-center justify-between text-xs font-bold text-amber-600 dark:text-amber-400 group-hover:underline">
          <span>View Performance</span>
          <FontAwesomeIcon icon={faArrowRight} className="text-xs group-hover:translate-x-1 transition-transform" />
        </div>
      </button>
    </div>
  );
}
