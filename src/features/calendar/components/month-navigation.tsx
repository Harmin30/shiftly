"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface MonthNavigationProps {
  currentDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
}

export function MonthNavigation({
  currentDate,
  onPrevMonth,
  onNextMonth,
  onToday,
}: MonthNavigationProps) {
  const monthYearLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(currentDate);

  const isCurrentMonthThisYear = () => {
    const today = new Date();
    return (
      today.getMonth() === currentDate.getMonth() &&
      today.getFullYear() === currentDate.getFullYear()
    );
  };

  return (
    <div className="flex items-center justify-between px-1 py-1">
      {/* Month & Year Title */}
      <div className="flex items-center gap-2">
        <h2 className="text-xl font-black tracking-tight text-foreground">
          {monthYearLabel}
        </h2>
        {!isCurrentMonthThisYear() && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToday}
            className="h-7 text-[11px] font-bold px-2 rounded-full bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer"
          >
            Today
          </Button>
        )}
      </div>

      {/* Prev / Next Controls */}
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          onClick={onPrevMonth}
          aria-label="Previous Month"
          className="h-9 w-9 rounded-xl border-border/60 hover:bg-muted text-foreground cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={onNextMonth}
          aria-label="Next Month"
          className="h-9 w-9 rounded-xl border-border/60 hover:bg-muted text-foreground cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
