"use client";

import { Stethoscope } from "lucide-react";
import type { DepartmentMonthStat } from "../utils/activity-utils";

export interface DepartmentHoursCardProps {
  departmentStats: DepartmentMonthStat[];
}

export function DepartmentHoursCard({ departmentStats }: DepartmentHoursCardProps) {
  if (departmentStats.length === 0) return null;

  return (
    <div className="p-5 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-4">
      {/* Header */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3">
        <div className="flex items-center gap-2">
          <Stethoscope className="h-4 w-4 text-primary" />
          <span className="text-xs font-bold text-foreground">Department Hours</span>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
          {departmentStats.length} {departmentStats.length === 1 ? "Department" : "Departments"}
        </span>
      </div>

      {/* List of Department Progress Bars */}
      <div className="space-y-3">
        {departmentStats.map((stat) => (
          <div key={stat.department} className="space-y-1.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-foreground truncate pr-2">
                {stat.department}
              </span>
              <div className="flex items-center gap-2 shrink-0 font-mono">
                <span className="font-extrabold text-foreground">{stat.formattedTime}</span>
                <span className="text-[10px] font-bold text-muted-foreground">({stat.percentage}%)</span>
              </div>
            </div>

            {/* Horizontal Bar */}
            <div className="h-2 w-full bg-muted/40 rounded-full overflow-hidden">
              <div
                style={{ width: `${Math.max(4, stat.percentage)}%` }}
                className="h-full rounded-full bg-primary transition-all duration-300"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
