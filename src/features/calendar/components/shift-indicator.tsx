"use client";

import type { PersonalShift, LeaveEntry } from "@/lib/store/types";

export interface ShiftIndicatorProps {
  shifts?: PersonalShift[];
  shift?: PersonalShift;
  leave?: LeaveEntry;
}

function renderDot(s: PersonalShift, idx: number) {
  if (s.status === "completed") {
    return (
      <span
        key={s.id || idx}
        title="Shift Completed"
        className="h-1.5 w-1.5 rounded-full bg-emerald-500 ring-2 ring-emerald-500/20"
      />
    );
  }

  if (s.status === "active") {
    return (
      <span
        key={s.id || idx}
        title="On Duty"
        className="h-2 w-2 rounded-full bg-amber-500 animate-pulse ring-2 ring-amber-500/40"
      />
    );
  }

  if (s.status === "missed") {
    return (
      <span
        key={s.id || idx}
        title="Missed Shift"
        className="h-1.5 w-1.5 rounded-full bg-rose-500"
      />
    );
  }

  return (
    <span
      key={s.id || idx}
      title="Scheduled Shift"
      className="h-1.5 w-1.5 rounded-full bg-sky-400"
    />
  );
}

export function ShiftIndicator({ shifts, shift, leave }: ShiftIndicatorProps) {
  const activeShifts = shifts && shifts.length > 0 ? shifts : shift ? [shift] : [];

  if (activeShifts.length > 0) {
    return (
      <div className="flex items-center justify-center gap-1">
        {activeShifts.slice(0, 3).map((s, idx) => renderDot(s, idx))}
      </div>
    );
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
