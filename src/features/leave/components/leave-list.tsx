"use client";

import type { LeaveEntry } from "@/lib/store/types";
import { LeaveCard } from "./leave-card";

export interface LeaveListProps {
  upcomingLeaves: LeaveEntry[];
  pastLeaves: LeaveEntry[];
  onSelectLeave: (leave: LeaveEntry) => void;
}

function groupPastLeavesByMonth(leaves: LeaveEntry[]): Array<{ monthLabel: string; leaves: LeaveEntry[] }> {
  const map: Record<string, LeaveEntry[]> = {};

  leaves.forEach((l) => {
    const dateStr = l.startDate || l.date || "";
    const dObj = new Date(dateStr + "T00:00:00");
    const monthLabel = isNaN(dObj.getTime())
      ? "Past Leave"
      : new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric" }).format(dObj);

    if (!map[monthLabel]) {
      map[monthLabel] = [];
    }
    map[monthLabel].push(l);
  });

  return Object.entries(map).map(([monthLabel, leaves]) => ({
    monthLabel,
    leaves,
  }));
}

export function LeaveList({ upcomingLeaves, pastLeaves, onSelectLeave }: LeaveListProps) {
  const groupedPast = groupPastLeavesByMonth(pastLeaves);

  return (
    <div className="space-y-6">
      {/* Upcoming Leave Section */}
      {upcomingLeaves.length > 0 && (
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Upcoming Leave ({upcomingLeaves.length})
            </span>
          </div>

          <div className="space-y-2">
            {upcomingLeaves.map((leave) => (
              <LeaveCard key={leave.id} leave={leave} onClick={onSelectLeave} />
            ))}
          </div>
        </div>
      )}

      {/* Past Leave Section Grouped by Month */}
      {groupedPast.length > 0 && (
        <div className="space-y-4">
          <div className="px-1 border-b border-border/40 pb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-muted-foreground">
              Past Leave History
            </span>
          </div>

          {groupedPast.map((group) => (
            <div key={group.monthLabel} className="space-y-2">
              <h4 className="text-xs font-bold text-muted-foreground px-1">
                {group.monthLabel}
              </h4>
              <div className="space-y-2">
                {group.leaves.map((leave) => (
                  <LeaveCard key={leave.id} leave={leave} onClick={onSelectLeave} />
                ))}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
