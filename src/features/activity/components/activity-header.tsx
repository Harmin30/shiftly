"use client";

import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import type { TimeRange } from "../utils/activity-utils";
import { CalendarRange } from "lucide-react";

export interface ActivityHeaderProps {
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  targetMonthDate?: Date;
  completedShifts?: number;
  totalWorkedTime?: string;
  customStartDate?: string;
  customEndDate?: string;
  onCustomDateChange?: (startIso: string, endIso: string) => void;
  periodLabel?: string;
}

export function ActivityHeader({
  timeRange,
  onTimeRangeChange,
  targetMonthDate,
  completedShifts = 0,
  totalWorkedTime = "0 min",
  customStartDate = "",
  customEndDate = "",
  onCustomDateChange,
  periodLabel,
}: ActivityHeaderProps) {
  const monthLabel = targetMonthDate
    ? targetMonthDate.toLocaleString("default", { month: "long", year: "numeric" })
    : "Current Month";

  const displayLabel = periodLabel || (timeRange === "month" ? monthLabel : timeRange === "week" ? "This Week" : "Custom Period");
  const hasShifts = completedShifts > 0;

  const setPresetLast7Days = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 6);
    if (onCustomDateChange) {
      onCustomDateChange(start.toISOString().split("T")[0], end.toISOString().split("T")[0]);
    }
  };

  const setPresetLast30Days = () => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 29);
    if (onCustomDateChange) {
      onCustomDateChange(start.toISOString().split("T")[0], end.toISOString().split("T")[0]);
    }
  };

  return (
    <div className="space-y-3 pb-3 border-b border-border/40">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2.5">
            <Heading variant="h2" className="text-2xl font-black tracking-tight text-foreground">
              Activity
            </Heading>
            <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 flex items-center gap-1">
              <CalendarRange className="h-3 w-3" />
              <span>{displayLabel}</span>
            </span>
          </div>

          <Text variant="body" className="text-xs font-medium text-muted-foreground block">
            {hasShifts ? (
              <>
                You&apos;ve completed <strong className="text-foreground font-bold">{completedShifts} {completedShifts === 1 ? "shift" : "shifts"}</strong> and worked <strong className="text-primary font-bold">{totalWorkedTime}</strong> in this period.
              </>
            ) : (
              "Track your work history, department hours, and shift performance."
            )}
          </Text>
        </div>

        {/* Time Range Switcher: Week | Month | Custom Date */}
        <div className="flex items-center p-1 rounded-2xl bg-muted/40 border border-border/50 self-start sm:self-auto shrink-0">
          {(["week", "month", "custom"] as TimeRange[]).map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => onTimeRangeChange(range)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold capitalize transition-all cursor-pointer ${
                timeRange === range
                  ? "bg-primary text-primary-foreground shadow-xs scale-102"
                  : "text-muted-foreground hover:text-foreground hover:bg-muted/50 font-semibold"
              }`}
            >
              {range === "custom" ? "Custom Range" : range}
            </button>
          ))}
        </div>
      </div>

      {/* Custom Date Range Controls (Visible when Custom is selected) */}
      {timeRange === "custom" && (
        <div className="p-3.5 rounded-2xl bg-card border border-primary/20 space-y-3 animate-in fade-in-0">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <CalendarRange className="h-3.5 w-3.5 text-primary" />
              <span>Select Custom Date Range</span>
            </span>

            {/* Quick Presets */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={setPresetLast7Days}
                className="text-[10px] font-bold px-2 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground cursor-pointer"
              >
                Last 7 Days
              </button>
              <button
                type="button"
                onClick={setPresetLast30Days}
                className="text-[10px] font-bold px-2 py-1 rounded-lg bg-muted hover:bg-muted/80 text-foreground cursor-pointer"
              >
                Last 30 Days
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label htmlFor="custom-start-date" className="text-[11px] font-bold text-muted-foreground block">
                Start Date
              </label>
              <input
                id="custom-start-date"
                type="date"
                value={customStartDate}
                onChange={(e) => onCustomDateChange?.(e.target.value, customEndDate)}
                className="w-full h-9 px-3 rounded-xl bg-background border border-border text-xs font-mono font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
              />
            </div>

            <div className="space-y-1">
              <label htmlFor="custom-end-date" className="text-[11px] font-bold text-muted-foreground block">
                End Date
              </label>
              <input
                id="custom-end-date"
                type="date"
                value={customEndDate}
                onChange={(e) => onCustomDateChange?.(customStartDate, e.target.value)}
                className="w-full h-9 px-3 rounded-xl bg-background border border-border text-xs font-mono font-bold text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40 cursor-pointer"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
