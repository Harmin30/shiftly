"use client";

import type { PersonalShift, LeaveEntry } from "@/lib/store/types";
import type { CalendarDay } from "../utils/calendar-utils";
import { findShiftsForDate, findLeaveForDate } from "../utils/calendar-utils";
import { DayCell } from "./day-cell";

export interface MonthGridProps {
  days: CalendarDay[];
  shifts: PersonalShift[];
  leaves: LeaveEntry[];
  selectedDateString: string;
  onSelectDay: (day: CalendarDay) => void;
}

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function MonthGrid({
  days,
  shifts,
  leaves,
  selectedDateString,
  onSelectDay,
}: MonthGridProps) {
  return (
    <div className="bg-card rounded-3xl border border-border/80 p-3 shadow-sm space-y-2">
      {/* Weekday Row Header */}
      <div className="grid grid-cols-7 text-center pb-1 border-b border-border/40">
        {WEEKDAYS.map((dayName) => (
          <span
            key={dayName}
            className="text-[11px] font-bold text-muted-foreground uppercase tracking-wider py-1"
          >
            {dayName}
          </span>
        ))}
      </div>

      {/* 7-Column Days Grid */}
      <div className="grid grid-cols-7 gap-1">
        {days.map((day) => {
          const dayShifts = findShiftsForDate(shifts, day.dateString);
          const leave = findLeaveForDate(leaves, day.dateString);
          const isSelected = day.dateString === selectedDateString;

          return (
            <DayCell
              key={day.dateString}
              day={day}
              shifts={dayShifts}
              shift={dayShifts[0]}
              leave={leave}
              isSelected={isSelected}
              onSelect={onSelectDay}
            />
          );
        })}
      </div>
    </div>
  );
}
