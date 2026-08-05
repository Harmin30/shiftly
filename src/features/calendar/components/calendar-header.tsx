"use client";

import { Plus, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface CalendarHeaderProps {
  onScheduleShift: () => void;
  onToday?: () => void;
  isSelectedToday?: boolean;
}

export function CalendarHeader({
  onScheduleShift,
  onToday,
  isSelectedToday = true,
}: CalendarHeaderProps) {
  return (
    <div className="flex items-center justify-between px-1 pb-1">
      <div>
        <h1 className="text-3xl font-black tracking-tight text-foreground">
          Calendar
        </h1>
        <p className="text-xs font-semibold text-muted-foreground pt-0.5">
          Work history &amp; shift schedule
        </p>
      </div>

      <div className="flex items-center gap-1.5">
        {/* Compact, Sleek Today Quick-Jump Action Button */}
        {!isSelectedToday && onToday && (
          <button
            type="button"
            onClick={onToday}
            className="h-8 px-2.5 rounded-full font-black text-[11px] tracking-tight gap-1 inline-flex items-center justify-center bg-primary/10 text-primary hover:bg-primary/20 border border-primary/30 cursor-pointer active:scale-95 transition-all shadow-2xs shrink-0"
            title="Jump to Today"
          >
            <RotateCcw className="h-3 w-3 stroke-[2.5]" />
            <span>Today</span>
          </button>
        )}

        {/* Schedule Shift Header Action Button */}
        <Button
          size="sm"
          onClick={onScheduleShift}
          className="h-9 sm:h-10 rounded-full font-bold bg-primary text-primary-foreground text-xs gap-1.5 px-3.5 shadow-sm hover:bg-primary/90 cursor-pointer active:scale-95 transition-transform"
        >
          <Plus className="h-4 w-4 stroke-[2.5]" />
          <span>Shift</span>
        </Button>
      </div>
    </div>
  );
}
