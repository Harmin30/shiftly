"use client";

import { Plus, Palmtree, Copy, Sun } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface EmptyDayStateProps {
  dateString?: string;
  onScheduleShift: () => void;
  onMarkLeave?: () => void;
  onDuplicatePreviousDay?: () => void;
  hasPreviousDayShifts?: boolean;
}

export function EmptyDayState({
  onScheduleShift,
  onMarkLeave,
  onDuplicatePreviousDay,
  hasPreviousDayShifts = false,
}: EmptyDayStateProps) {
  return (
    <div className="p-4 sm:p-5 text-center space-y-3 bg-card rounded-3xl border border-border/60 shadow-2xs animate-in fade-in-0">
      <div className="h-9 w-9 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 mx-auto">
        <Sun className="h-5 w-5 animate-pulse" />
      </div>

      <div className="space-y-0.5 max-w-xs mx-auto">
        <h4 className="text-sm font-extrabold text-foreground tracking-tight">No shifts scheduled</h4>
        <p className="text-[11px] text-muted-foreground font-medium">
          You don&apos;t have any shifts planned for this day. Enjoy your day!
        </p>
      </div>

      {/* Compact Single Row Action Buttons */}
      <div className="flex flex-wrap items-center justify-center gap-2 pt-1 max-w-sm mx-auto">
        {/* Primary CTA */}
        <Button
          type="button"
          onClick={onScheduleShift}
          className="h-8.5 px-4 rounded-xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-2xs text-xs gap-1.5 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Schedule Shift</span>
        </Button>

        {/* Secondary CTA: Mark Leave */}
        {onMarkLeave && (
          <Button
            type="button"
            variant="outline"
            onClick={onMarkLeave}
            className="h-8.5 px-3.5 rounded-xl font-bold text-xs gap-1.5 cursor-pointer border-purple-500/30 text-purple-700 dark:text-purple-300 hover:bg-purple-500/10"
          >
            <Palmtree className="h-3.5 w-3.5 text-purple-500" />
            <span>Mark Leave</span>
          </Button>
        )}

        {/* Secondary CTA: Duplicate Previous Day */}
        {hasPreviousDayShifts && onDuplicatePreviousDay && (
          <Button
            type="button"
            variant="ghost"
            onClick={onDuplicatePreviousDay}
            className="h-8.5 px-3 rounded-xl font-bold text-xs gap-1.5 cursor-pointer hover:bg-muted text-muted-foreground hover:text-foreground"
          >
            <Copy className="h-3 w-3 text-primary" />
            <span>Copy Prev Day</span>
          </Button>
        )}
      </div>
    </div>
  );
}
