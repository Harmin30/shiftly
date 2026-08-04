"use client";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { ShiftHistoryList } from "./shift-history-list";
import { DepartmentHoursCard } from "./department-hours-card";
import type { PersonalShift } from "@/lib/store/types";
import type { PeriodAnalytics, MonthlyStats } from "../utils/activity-utils";
import { CalendarCheck, Clock, Building2, Award, Timer, TrendingUp } from "lucide-react";

export interface ActivityDrilldownSheetsProps {
  analytics: PeriodAnalytics;
  monthlyStats: MonthlyStats;
  shifts: PersonalShift[];
  onSelectShift: (shift: PersonalShift) => void;
  // Sheet Open States
  isShiftHistoryOpen: boolean;
  onCloseShiftHistory: () => void;
  isWorkHoursOpen: boolean;
  onCloseWorkHours: () => void;
  isDepartmentsOpen: boolean;
  onCloseDepartments: () => void;
  isPerformanceOpen: boolean;
  onClosePerformance: () => void;
  isMonthlyReportOpen: boolean;
  onCloseMonthlyReport: () => void;
}

export function ActivityDrilldownSheets({
  analytics,
  monthlyStats,
  shifts,
  onSelectShift,
  isShiftHistoryOpen,
  onCloseShiftHistory,
  isWorkHoursOpen,
  onCloseWorkHours,
  isDepartmentsOpen,
  onCloseDepartments,
  isPerformanceOpen,
  onClosePerformance,
  isMonthlyReportOpen,
  onCloseMonthlyReport,
}: ActivityDrilldownSheetsProps) {
  const topDept = analytics.departmentBreakdown[0];
  const workingDays = analytics.workingDays || 1;
  const avgDailyHours = (analytics.totalWorkedMinutes / (60 * workingDays)).toFixed(1);

  return (
    <>
      {/* 1. Shift History Sheet */}
      <BottomSheet
        isOpen={isShiftHistoryOpen}
        onClose={onCloseShiftHistory}
        title={
          <div className="space-y-0.5">
            <h3 className="text-base font-black text-foreground tracking-tight">Completed Shifts</h3>
            <p className="text-xs font-semibold text-primary">{analytics.periodLabel}</p>
          </div>
        }
      >
        <div className="space-y-4">
          {/* Compact Summary Bar (3 columns in 1 clean row) */}
          <div className="grid grid-cols-3 gap-2 p-3 rounded-2xl bg-muted/30 border border-border/40 text-center">
            <div>
              <span className="text-xl font-black font-mono text-foreground block">{analytics.completedShifts}</span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">Completed</span>
            </div>
            <div className="border-x border-border/40">
              <span className="text-xl font-black font-mono text-foreground block">{analytics.avgShiftTimeFormatted}</span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">Average</span>
            </div>
            <div>
              <span className="text-xl font-black font-mono text-primary block">{analytics.totalWorkedTimeFormatted}</span>
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">Worked</span>
            </div>
          </div>

          <ShiftHistoryList
            shifts={shifts}
            onSelectShift={(shift) => {
              onCloseShiftHistory();
              onSelectShift(shift);
            }}
          />
        </div>
      </BottomSheet>

      {/* 2. Work Hours Sheet */}
      <BottomSheet
        isOpen={isWorkHoursOpen}
        onClose={onCloseWorkHours}
        title={
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <Clock className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Work Hours Analytics</h3>
              <p className="text-xs text-muted-foreground font-medium">
                {analytics.totalWorkedTimeFormatted} worked across {workingDays} days
              </p>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="p-3 rounded-2xl bg-primary/10 border border-primary/20 space-y-1">
              <span className="text-[10px] font-bold text-primary uppercase block">Total Hours</span>
              <span className="text-xl font-black font-mono text-foreground block">{analytics.totalWorkedTimeFormatted}</span>
            </div>
            <div className="p-3 rounded-2xl bg-muted/30 border border-border/40 space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase block">Daily Avg</span>
              <span className="text-xl font-black font-mono text-foreground block">{avgDailyHours}h / day</span>
            </div>
            <div className="p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-1">
              <span className="text-[10px] font-bold text-amber-600 dark:text-amber-400 uppercase block">Overtime</span>
              <span className="text-xl font-black font-mono text-amber-600 dark:text-amber-400 block">{analytics.overtimeHours}h</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-muted/20 border border-border/40 space-y-3">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Hours Breakdown</h4>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between py-1.5 border-b border-border/30">
                <span className="text-muted-foreground font-medium">Working Days Logged</span>
                <span className="font-mono font-bold text-foreground">{analytics.workingDays} days</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border/30">
                <span className="text-muted-foreground font-medium">Average Hours per Shift</span>
                <span className="font-mono font-bold text-foreground">{analytics.avgShiftTimeFormatted}</span>
              </div>
              <div className="flex items-center justify-between py-1.5 border-b border-border/30">
                <span className="text-muted-foreground font-medium">Total Overtime Logged</span>
                <span className="font-mono font-bold text-amber-600 dark:text-amber-400">+{analytics.overtimeHours} hours</span>
              </div>
            </div>
          </div>
        </div>
      </BottomSheet>

      {/* 3. Department Insights Sheet */}
      <BottomSheet
        isOpen={isDepartmentsOpen}
        onClose={onCloseDepartments}
        title={
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-xl bg-blue-500/10 flex items-center justify-center text-blue-500">
              <Building2 className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Department Analytics</h3>
              <p className="text-xs text-muted-foreground font-medium">
                Distribution across {analytics.departmentBreakdown.length} departments
              </p>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <DepartmentHoursCard departmentStats={analytics.departmentBreakdown} />
        </div>
      </BottomSheet>

      {/* 4. Performance Insights Sheet */}
      <BottomSheet
        isOpen={isPerformanceOpen}
        onClose={onClosePerformance}
        title={
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-xl bg-amber-500/10 flex items-center justify-center text-amber-500">
              <Award className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Performance Insights</h3>
              <p className="text-xs text-muted-foreground font-medium">
                Pace and milestone metrics for {analytics.periodLabel}
              </p>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 space-y-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-600 dark:text-amber-400 block">
              Longest Shift Record
            </span>
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-black font-mono text-foreground">{analytics.longestShiftTimeFormatted}</span>
              {analytics.longestShiftDate && (
                <span className="text-xs font-bold text-amber-600 dark:text-amber-400">Completed on {analytics.longestShiftDate}</span>
              )}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-card border border-border/60 space-y-2">
            <h4 className="text-xs font-bold text-foreground uppercase tracking-wider">Consistency Summary</h4>
            <p className="text-xs text-muted-foreground font-medium leading-relaxed">
              You maintain an average pace of <strong className="text-foreground">{analytics.avgShiftTimeFormatted}</strong> per shift.
              {topDept ? (
                <> Your primary specialty focus was <strong className="text-primary">{topDept.department}</strong> ({topDept.percentage}% of time).</>
              ) : null}
            </p>
          </div>
        </div>
      </BottomSheet>

      {/* 5. Full Monthly Report Sheet */}
      <BottomSheet
        isOpen={isMonthlyReportOpen}
        onClose={onCloseMonthlyReport}
        title={
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <TrendingUp className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-base font-bold text-foreground">Full Monthly Report</h3>
              <p className="text-xs text-muted-foreground font-medium">
                Comprehensive summary for {monthlyStats.monthLabel}
              </p>
            </div>
          </div>
        }
      >
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 rounded-2xl bg-muted/30 border border-border/40 space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                <Clock className="h-3 w-3 text-primary" /> Worked Hours
              </span>
              <span className="text-xl font-black font-mono text-foreground block">{monthlyStats.totalWorkedTime}</span>
              <span className="text-[10px] text-muted-foreground font-medium block">Total hours logged</span>
            </div>

            <div className="p-3 rounded-2xl bg-muted/30 border border-border/40 space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                <CalendarCheck className="h-3 w-3 text-emerald-500" /> Completed Shifts
              </span>
              <span className="text-xl font-black font-mono text-foreground block">{monthlyStats.totalShifts}</span>
              <span className="text-[10px] text-muted-foreground font-medium block">Shifts completed</span>
            </div>

            <div className="p-3 rounded-2xl bg-muted/30 border border-border/40 space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                <Timer className="h-3 w-3 text-primary" /> Average Shift
              </span>
              <span className="text-xl font-black font-mono text-foreground block">{monthlyStats.avgShiftTime}</span>
              <span className="text-[10px] text-muted-foreground font-medium block">Average duration</span>
            </div>

            <div className="p-3 rounded-2xl bg-muted/30 border border-border/40 space-y-1">
              <span className="text-[10px] font-bold text-muted-foreground uppercase flex items-center gap-1">
                <Award className="h-3 w-3 text-emerald-500" /> Longest Shift
              </span>
              <span className="text-xl font-black font-mono text-emerald-600 dark:text-emerald-400 block">{monthlyStats.longestShiftTime}</span>
              <span className="text-[10px] text-muted-foreground font-medium block">{monthlyStats.longestShiftDate || "N/A"}</span>
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-between">
            <div>
              <span className="text-xs font-bold text-amber-600 dark:text-amber-400 block">Total Overtime Hours</span>
              <span className="text-[11px] text-muted-foreground font-medium">Accumulated beyond 8h standard shift</span>
            </div>
            <span className="text-2xl font-black font-mono text-amber-600 dark:text-amber-400">+{monthlyStats.overtimeHours}h</span>
          </div>
        </div>
      </BottomSheet>
    </>
  );
}
