"use client";

import { BarChart3 } from "lucide-react";
import type { DayBarData } from "../utils/activity-utils";

export interface WeeklyHoursChartProps {
  days: DayBarData[];
  selectedDayIso?: string;
  onSelectDay: (dateIso?: string) => void;
}

export function WeeklyHoursChart({ days, selectedDayIso, onSelectDay }: WeeklyHoursChartProps) {
  const maxHours = Math.max(...days.map((d) => d.hours), 12);
  const totalWeekHours = days.reduce((acc, d) => acc + d.hours, 0);

  return (
    <div className="p-5 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-4">
      {/* Chart Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-4 w-4 text-primary" />
          <span className="text-xs font-bold text-foreground">Weekly Hours</span>
        </div>

        {selectedDayIso ? (
          <button
            type="button"
            onClick={() => onSelectDay(undefined)}
            className="text-[11px] font-bold text-primary hover:underline cursor-pointer"
          >
            Clear Day Filter ✕
          </button>
        ) : (
          <span className="text-[11px] text-muted-foreground font-semibold">
            {totalWeekHours === 0 ? "No work recorded this week" : "Tap a day to filter history"}
          </span>
        )}
      </div>

      {/* Bar Chart Matrix */}
      <div className="grid grid-cols-7 gap-2 items-end h-36 pt-4 px-1">
        {days.map((d) => {
          const heightPercent = d.hours > 0 ? Math.min(100, Math.max(12, (d.hours / maxHours) * 100)) : 6;
          const isSelected = selectedDayIso === d.dateIso;

          return (
            <button
              key={d.dayLabel}
              type="button"
              title={`${d.dayLabel}: ${d.hours}h worked (${d.shiftCount} ${d.shiftCount === 1 ? "shift" : "shifts"})`}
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
