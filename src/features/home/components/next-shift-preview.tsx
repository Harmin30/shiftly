"use client";

import type { PersonalShift } from "@/lib/store/types";
import { Text } from "@/components/typography/text";
import { Badge } from "@/components/ui/badge";
import { Calendar } from "lucide-react";

export interface NextShiftPreviewProps {
  shift?: PersonalShift;
}

export function NextShiftPreview({ shift }: NextShiftPreviewProps) {
  if (!shift) {
    return (
      <div className="rounded-3xl border border-border/50 bg-card p-5 space-y-2 shadow-xs">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Calendar className="h-4 w-4 text-primary/80" />
          <span>Next Shift</span>
        </div>
        <div className="space-y-0.5 pt-1">
          <Text className="text-sm font-semibold text-foreground">
            No upcoming shifts scheduled.
          </Text>
          <Text variant="caption" muted className="text-xs">
            Schedule your next shift when you&apos;re ready.
          </Text>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-3xl border border-border/50 bg-card p-5 space-y-3 shadow-xs">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-muted-foreground">
          <Calendar className="h-4 w-4 text-primary" />
          <span>Next Shift</span>
        </div>
        <Badge variant="outline" className="text-[11px] font-mono px-2.5 py-0.5 border-border/80 bg-muted/30">
          {shift.dateLabel || "Upcoming"}
        </Badge>
      </div>

      <div className="flex items-center justify-between text-sm">
        <div className="font-bold text-foreground">
          {shift.shiftName || shift.department}
        </div>
        <div className="font-mono text-xs text-muted-foreground bg-muted/40 px-2.5 py-1 rounded-lg">
          {shift.scheduledStart} → {shift.scheduledEnd}
        </div>
      </div>

      <Text variant="caption" muted className="text-xs block truncate">
        {shift.hospital} · {shift.department}
      </Text>
    </div>
  );
}
