"use client";

import type { PersonalShift } from "@/lib/store/types";
import { AlertTriangle, LogOut, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface PreviousShiftBannerProps {
  shift: PersonalShift;
  onEndPreviousShift: () => void;
  onDismiss: () => void;
}

export function PreviousShiftBanner({
  shift,
  onEndPreviousShift,
  onDismiss,
}: PreviousShiftBannerProps) {
  return (
    <div className="rounded-3xl border border-amber-500/30 bg-amber-500/10 p-5 space-y-3 shadow-xs animate-in fade-in-0 slide-in-from-top-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-2.5 text-amber-700 dark:text-amber-300 font-bold text-sm">
          <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>Active Shift From Previous Day</span>
        </div>
        <button
          type="button"
          onClick={onDismiss}
          className="text-muted-foreground hover:text-foreground p-1 rounded-lg"
          title="Dismiss"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <p className="text-xs text-foreground/90 font-medium leading-relaxed">
        You have an active shift started on <strong>{shift.dateLabel || shift.date}</strong> at <strong>{shift.actualStart}</strong> ({shift.hospital} · {shift.department}). Please resolve it before starting a new shift.
      </p>

      <div className="flex items-center gap-2 pt-1">
        <Button
          size="sm"
          onClick={onEndPreviousShift}
          className="rounded-xl font-bold bg-amber-600 hover:bg-amber-700 text-white text-xs gap-1.5 shadow-2xs cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>End Previous Shift</span>
        </Button>
        <Button
          size="sm"
          variant="outline"
          onClick={onDismiss}
          className="rounded-xl font-semibold border-amber-500/30 text-foreground hover:bg-amber-500/10 text-xs cursor-pointer"
        >
          Dismiss
        </Button>
      </div>
    </div>
  );
}
