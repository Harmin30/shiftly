"use client";

import { BarChart3, ChevronLeft, ChevronRight, RotateCcw } from "lucide-react";
import type { DayBarData } from "../utils/activity-utils";

export interface WeeklyHoursChartProps {
  days: DayBarData[];
  selectedDayIso?: string;
  onSelectDay: (dateIso?: string) => void;
  onPrevWeek?: () => void;
  onNextWeek?: () => void;
  onCurrentWeek?: () => void;
  weekDateRangeLabel?: string;
  isCurrentWeek?: boolean;
}

export function WeeklyHoursChart({
  days,
  selectedDayIso,
  onSelectDay,
  onPrevWeek,
  onNextWeek,
  onCurrentWeek,
  weekDateRangeLabel,
  isCurrentWeek = true,
}: WeeklyHoursChartProps) {
  const maxHours = Math.max(...days.map((d) => d.hours), 12);
  const totalWeekHours = days.reduce((acc, d) => acc + d.hours, 0);
  const dailyAverage = (totalWeekHours / 7).toFixed(1);

  // Derive date range label if not passed
  const firstDay = days[0]?.dateIso;
  const lastDay = days[6]?.dateIso;
  const formattedRange = weekDateRangeLabel || (firstDay && lastDay ? `${firstDay} to ${lastDay}` : "This Week");

  return (
    <div className="p-5 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-4">
      {/* Chart Header with Stepper Navigation */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          <div>
            <h3 className="text-xs font-bold text-foreground flex items-center gap-1.5">
              <span>Weekly Hours</span>
              {isCurrentWeek && (
                <span className="text-[9px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
                  Current Week
                </span>
              )}
            </h3>
            <p className="text-[11px] text-muted-foreground font-medium">
              Total: <strong className="text-foreground font-bold">{totalWeekHours}h</strong> · Daily Avg: <strong className="text-primary font-bold">{dailyAverage}h/day</strong>
            </p>
          </div>
        </div>

        {/* Week Stepper Controls & Filter Toggle */}
        <div className="flex items-center gap-2">
          {selectedDayIso ? (
            <button
              type="button"
              onClick={() => onSelectDay(undefined)}
              className="text-[11px] font-bold text-primary hover:underline cursor-pointer bg-primary/10 px-2.5 py-1 rounded-xl"
            >
              Clear Filter ✕
            </button>
          ) : (
            <div className="flex items-center gap-1">
              {onPrevWeek && (
                <button
                  type="button"
                  onClick={onPrevWeek}
                  aria-label="Previous Week"
                  className="h-7 w-7 rounded-xl bg-muted/50 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                >
                  <ChevronLeft className="h-4 w-4" />
                </button>
              )}

              <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-xl bg-muted/30 text-foreground">
                {formattedRange}
              </span>

              {onNextWeek && (
                <button
                  type="button"
                  onClick={onNextWeek}
                  aria-label="Next Week"
                  className="h-7 w-7 rounded-xl bg-muted/50 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
                >
                  <ChevronRight className="h-4 w-4" />
                </button>
              )}

              {!isCurrentWeek && onCurrentWeek && (
                <button
                  type="button"
                  onClick={onCurrentWeek}
                  title="Jump to Current Week"
                  className="h-7 w-7 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary flex items-center justify-center cursor-pointer transition-colors ml-1"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Bar Chart Matrix */}
      <div className="grid grid-cols-7 gap-2 items-end h-36 pt-2 px-1">
        {days.map((d) => {
          const heightPercent = d.hours > 0 ? Math.min(100, Math.max(12, (d.hours / maxHours) * 100)) : 6;
          const isSelected = selectedDayIso === d.dateIso;

          return (
            <button
              key={d.dayLabel}
              type="button"
              title={`${d.dayLabel} (${d.dateIso}): ${d.hours}h worked (${d.shiftCount} ${d.shiftCount === 1 ? "shift" : "shifts"})`}
              onClick={() => onSelectDay(isSelected ? undefined : d.dateIso)}
              className="flex flex-col items-center gap-1.5 h-full justify-end group cursor-pointer relative"
            >
              {/* Hours Value Label & Shift Subtitle */}
              <div className="flex flex-col items-center">
                <span
                  className={`text-[10px] font-mono font-bold transition-colors ${
                    d.hours > 0 ? "text-muted-foreground group-hover:text-foreground" : "text-muted-foreground/50"
                  }`}
                >
                  {d.hours > 0 ? `${d.hours}h` : "0h"}
                </span>
                {d.shiftCount > 0 && (
                  <span className="text-[9px] font-mono text-muted-foreground/60 scale-90">
                    {d.shiftCount}s
                  </span>
                )}
              </div>

              {/* Bar Fill Container */}
              <div className="w-full max-w-[28px] bg-muted/30 rounded-xl flex items-end h-full overflow-hidden p-0.5">
                <div
                  style={{ height: `${heightPercent}%` }}
                  className={`w-full rounded-lg transition-all duration-200 ${
                    isSelected
                      ? "bg-primary shadow-xs ring-2 ring-primary/40 scale-105"
                      : d.hours > 0
                      ? "bg-primary/80 group-hover:bg-primary"
                      : "bg-muted-foreground/20 group-hover:bg-muted-foreground/40"
                  }`}
                />
              </div>

              {/* Day Label */}
              <span
                className={`text-[11px] font-bold transition-colors ${
                  isSelected ? "text-primary font-extrabold" : "text-muted-foreground group-hover:text-foreground"
                }`}
              >
                {d.dayLabel}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
