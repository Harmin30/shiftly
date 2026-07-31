"use client";

import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import type { TimeRange } from "../utils/activity-utils";

export interface ActivityHeaderProps {
  timeRange: TimeRange;
  onTimeRangeChange: (range: TimeRange) => void;
  targetMonthDate?: Date;
}

export function ActivityHeader({ timeRange, onTimeRangeChange, targetMonthDate }: ActivityHeaderProps) {
  const monthLabel = targetMonthDate
    ? targetMonthDate.toLocaleString("default", { month: "long", year: "numeric" })
    : "Current Month";

  return (
    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-border/40">
      <div>
        <Heading variant="h2" className="text-2xl font-black tracking-tight text-foreground">
          Activity
        </Heading>
        <Text variant="body" className="text-xs font-bold text-primary">
          Showing {monthLabel}
        </Text>
      </div>

      {/* Time Range Switcher: Week / Month */}
      <div className="flex items-center p-1 rounded-2xl bg-muted/40 border border-border/50 self-start sm:self-auto">
        {(["week", "month"] as TimeRange[]).map((range) => (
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
            {range}
          </button>
        ))}
      </div>
    </div>
  );
}
