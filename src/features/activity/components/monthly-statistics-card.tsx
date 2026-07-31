"use client";

import { useState } from "react";
import { ChevronLeft, ChevronRight, Calendar, Award, Zap, Timer, Clock, CalendarCheck, RotateCcw } from "lucide-react";
import type { MonthlyStats } from "../utils/activity-utils";
import { Button } from "@/components/ui/button";

export interface MonthlyStatisticsCardProps {
  stats: MonthlyStats;
  targetMonthDate: Date;
  onMonthDateChange: (newDate: Date) => void;
}

const MONTH_NAMES = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"
];

export function MonthlyStatisticsCard({
  stats,
  targetMonthDate,
  onMonthDateChange,
}: MonthlyStatisticsCardProps) {
  const [isPopoverOpen, setIsPopoverOpen] = useState<boolean>(false);

  const currentYear = targetMonthDate.getFullYear();
  const currentMonthIdx = targetMonthDate.getMonth();

  const now = new Date();
  const realCurrentYear = now.getFullYear();
  const realCurrentMonthIdx = now.getMonth();

  const handlePrevMonth = () => {
    const d = new Date(targetMonthDate);
    d.setMonth(d.getMonth() - 1);
    onMonthDateChange(d);
  };

  const handleNextMonth = () => {
    const d = new Date(targetMonthDate);
    d.setMonth(d.getMonth() + 1);
    // Do not allow selecting future months
    if (d > now) return;
    onMonthDateChange(d);
  };

  const isNextDisabled =
    currentYear > realCurrentYear ||
    (currentYear === realCurrentYear && currentMonthIdx >= realCurrentMonthIdx);

  const handleSelectMonthYear = (monthIdx: number, year: number) => {
    const d = new Date(year, monthIdx, 1);
    if (d > now) return; // Block future months
    onMonthDateChange(d);
    setIsPopoverOpen(false);
  };

  const handleJumpToToday = () => {
    onMonthDateChange(new Date());
    setIsPopoverOpen(false);
  };

  return (
    <div className="p-5 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-4">
      {/* Card Header with Stepper & Month Picker Trigger */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3">
        <div className="flex items-center gap-2">
          <Award className="h-4 w-4 text-primary" />
          <span className="text-xs font-bold text-foreground">Selected Month Summary</span>
        </div>

        {/* Stepper + Popover Trigger: ◀  July 2026 ▼  ▶ */}
        <div className="relative flex items-center gap-1">
          <button
            type="button"
            onClick={handlePrevMonth}
            aria-label="Previous Month"
            className="h-7 w-7 rounded-xl bg-muted/50 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer transition-colors"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>

          <button
            type="button"
            onClick={() => setIsPopoverOpen((prev) => !prev)}
            className="px-2.5 py-1 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-extrabold text-xs flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>{stats.monthLabel}</span>
            <span className="text-[10px]">▼</span>
          </button>

          <button
            type="button"
            onClick={handleNextMonth}
            disabled={isNextDisabled}
            aria-label="Next Month"
            className={`h-7 w-7 rounded-xl flex items-center justify-center transition-colors ${
              isNextDisabled
                ? "bg-muted/20 text-muted-foreground/30 cursor-not-allowed"
                : "bg-muted/50 hover:bg-muted text-muted-foreground hover:text-foreground cursor-pointer"
            }`}
          >
            <ChevronRight className="h-4 w-4" />
          </button>

          {/* Inline Month Picker Popover */}
          {isPopoverOpen && (
            <div className="absolute right-0 top-9 z-30 w-64 bg-card rounded-2xl border border-border shadow-2xl p-4 space-y-3 animate-in fade-in-0 zoom-in-95">
              {/* Year Stepper */}
              <div className="flex items-center justify-between border-b border-border/40 pb-2">
                <button
                  type="button"
                  onClick={() => {
                    const d = new Date(targetMonthDate);
                    d.setFullYear(d.getFullYear() - 1);
                    onMonthDateChange(d);
                  }}
                  className="h-6 w-6 rounded-lg bg-muted flex items-center justify-center text-xs font-bold"
                >
                  ‹
                </button>
                <span className="text-xs font-mono font-bold text-foreground">
                  {currentYear}
                </span>
                <button
                  type="button"
                  disabled={currentYear >= realCurrentYear}
                  onClick={() => {
                    const d = new Date(targetMonthDate);
                    d.setFullYear(d.getFullYear() + 1);
                    if (d <= now) onMonthDateChange(d);
                  }}
                  className="h-6 w-6 rounded-lg bg-muted disabled:opacity-30 flex items-center justify-center text-xs font-bold"
                >
                  ›
                </button>
              </div>

              {/* Months 12-Grid */}
              <div className="grid grid-cols-3 gap-1.5">
                {MONTH_NAMES.map((mName, idx) => {
                  const isSelected = idx === currentMonthIdx;
                  const isFuture =
                    currentYear > realCurrentYear ||
                    (currentYear === realCurrentYear && idx > realCurrentMonthIdx);

                  return (
                    <button
                      key={mName}
                      type="button"
                      disabled={isFuture}
                      onClick={() => handleSelectMonthYear(idx, currentYear)}
                      className={`py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-xs"
                          : isFuture
                          ? "opacity-30 cursor-not-allowed text-muted-foreground"
                          : "hover:bg-muted text-muted-foreground hover:text-foreground font-semibold"
                      }`}
                    >
                      {mName} {isSelected && "✓"}
                    </button>
                  );
                })}
              </div>

              {/* 1-Tap Today Shortcut CTA */}
              <div className="pt-2 border-t border-border/40">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={handleJumpToToday}
                  className="w-full h-8 rounded-xl text-xs font-bold border-border cursor-pointer gap-1.5"
                >
                  <RotateCcw className="h-3 w-3 text-primary" />
                  <span>Current Month (Today)</span>
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Grid of Metrics (Value-First Typography Hierarchy) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {/* 1. Worked Hours */}
        <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/40 space-y-0.5 hover:border-border/70 transition-all">
          <span className="text-xl font-black font-mono tracking-tight text-foreground block">
            {stats.totalWorkedTime}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Clock className="h-3 w-3 text-primary" /> Worked Hours
          </span>
        </div>

        {/* 2. Working Days */}
        <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/40 space-y-0.5 hover:border-border/70 transition-all">
          <span className="text-xl font-black font-mono tracking-tight text-foreground block">
            {stats.workingDays} <span className="text-xs font-semibold text-muted-foreground">Days</span>
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Calendar className="h-3 w-3 text-primary" /> Working Days
          </span>
        </div>

        {/* 3. Completed Shifts */}
        <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/40 space-y-0.5 hover:border-border/70 transition-all">
          <span className="text-xl font-black font-mono tracking-tight text-foreground block">
            {stats.totalShifts} <span className="text-xs font-semibold text-muted-foreground">Shifts</span>
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <CalendarCheck className="h-3 w-3 text-primary" /> Completed Shifts
          </span>
        </div>

        {/* 4. Average Shift */}
        <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/40 space-y-0.5 hover:border-border/70 transition-all">
          <span className="text-xl font-black font-mono tracking-tight text-foreground block">
            {stats.avgShiftTime}
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Timer className="h-3 w-3 text-primary" /> Average Shift
          </span>
        </div>

        {/* 5. Longest Shift */}
        <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/40 space-y-0.5 hover:border-border/70 transition-all">
          <div className="flex items-baseline gap-1">
            <span className="text-xl font-black font-mono tracking-tight text-emerald-600 dark:text-emerald-400 block">
              {stats.longestShiftTime}
            </span>
            {stats.longestShiftDate && (
              <span className="text-[10px] font-bold text-muted-foreground">
                • {stats.longestShiftDate}
              </span>
            )}
          </div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Award className="h-3 w-3 text-emerald-500" /> Longest Shift
          </span>
        </div>

        {/* 6. Overtime */}
        <div className="p-3.5 rounded-2xl bg-muted/30 border border-border/40 space-y-0.5 hover:border-border/70 transition-all">
          <span className="text-xl font-black font-mono tracking-tight text-amber-600 dark:text-amber-400 block">
            {stats.overtimeHours}h
          </span>
          <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-1">
            <Zap className="h-3 w-3 text-amber-500" /> Overtime
          </span>
        </div>
      </div>
    </div>
  );
}
