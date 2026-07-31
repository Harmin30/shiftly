"use client";

import type { LeaveEntry } from "@/lib/store/types";
import { Calendar } from "lucide-react";

export interface LeaveCardProps {
  leave: LeaveEntry;
  onClick: (leave: LeaveEntry) => void;
}

export function LeaveCard({ leave, onClick }: LeaveCardProps) {
  const dateStr = leave.startDate || leave.date || "";
  const dateObj = new Date(dateStr + "T00:00:00");
  const formattedDate = isNaN(dateObj.getTime())
    ? dateStr
    : new Intl.DateTimeFormat("en-GB", {
        day: "numeric",
        month: "short",
        weekday: "short",
      }).format(dateObj);

  const isHalfDay = leave.leaveType === "half" || leave.daysCount === 0.5;

  return (
    <button
      type="button"
      onClick={() => onClick(leave)}
      className="w-full text-left p-4 rounded-2xl bg-card border border-border/60 hover:border-purple-500/40 shadow-2xs hover:shadow-xs transition-all space-y-2 cursor-pointer group active:scale-[0.99]"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-purple-700 dark:text-purple-300 bg-purple-500/10 px-2 py-0.5 rounded-lg flex items-center gap-1">
            <Calendar className="h-3 w-3 shrink-0" />
            {formattedDate}
          </span>
          <span className="text-xs font-extrabold text-foreground">
            {isHalfDay ? "Half Day Leave" : "Full Day Leave"}
          </span>
        </div>

        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-purple-500/10 text-purple-600 dark:text-purple-400">
          {isHalfDay ? "0.5 Day" : "1.0 Day"}
        </span>
      </div>

      {leave.reason && (
        <p className="text-xs text-muted-foreground font-medium line-clamp-1 italic pl-1">
          &quot;{leave.reason}&quot;
        </p>
      )}
    </button>
  );
}
