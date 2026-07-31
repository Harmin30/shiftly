"use client";

import type { PersonalShift, LeaveEntry } from "@/lib/store/types";

export interface ShiftIndicatorProps {
  shift?: PersonalShift;
  leave?: LeaveEntry;
}

export function ShiftIndicator({ shift, leave }: ShiftIndicatorProps) {
  if (shift) {
    if (shift.status === "completed") {
      return (
        <span
          title="Shift Completed"
          className="h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20"
        />
      );
    }

    if (shift.status === "active") {
      return (
        <span
          title="On Duty"
          className="h-2 w-2 rounded-full bg-amber-500 animate-pulse ring-2 ring-amber-500/40"
        />
      );
    }

    if (shift.status === "on_break") {
      return (
        <span
          title="On Break"
          className="h-1.5 w-1.5 rounded-full bg-sky-500 ring-2 ring-sky-500/20"
        />
      );
    }

    if (shift.status === "upcoming") {
      return (
        <span
          title="Scheduled Shift"
          className="h-1.5 w-1.5 rounded-full bg-sky-400"
        />
      );
    }
  }

  if (leave) {
    return (
      <span
        title={`Leave: ${leave.leaveType}`}
        className="h-1.5 w-1.5 rounded-full bg-purple-500 ring-2 ring-purple-500/20"
      />
    );
  }

  return null;
}
