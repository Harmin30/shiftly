"use client";

import { Stethoscope, Building2, Award } from "lucide-react";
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
          <div>
            <h3 className="text-xs font-bold text-foreground">Department Insights</h3>
            <p className="text-[11px] text-muted-foreground font-medium">
              Distribution of worked time by specialty &amp; ward
            </p>
          </div>
        </div>
        <span className="text-[10px] font-bold uppercase tracking-wider text-primary bg-primary/10 px-2.5 py-1 rounded-full">
          {departmentStats.length} {departmentStats.length === 1 ? "Department" : "Departments"}
        </span>
      </div>

      {/* List of Department Progress Bars & Explanations */}
      <div className="space-y-4">
        {departmentStats.map((stat, idx) => {
          const isTopDept = idx === 0;

          return (
            <div key={stat.department} className="space-y-1.5 p-3 rounded-2xl bg-muted/20 border border-border/40">
              <div className="flex items-center justify-between text-xs">
                <div className="flex items-center gap-2 pr-2 truncate">
                  <div className={`h-7 w-7 rounded-xl flex items-center justify-center shrink-0 ${
                    isTopDept ? "bg-primary/15 text-primary" : "bg-muted text-muted-foreground"
                  }`}>
                    {isTopDept ? <Award className="h-4 w-4" /> : <Building2 className="h-4 w-4" />}
                  </div>
                  <div>
                    <span className="font-bold text-foreground truncate block">
                      {stat.department}
                    </span>
                    <span className="text-[10px] text-muted-foreground font-medium block">
                      {isTopDept ? "Most worked department this month" : `Clinical assignment (${stat.percentage}% of total)`}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 font-mono text-right">
                  <div>
                    <span className="font-extrabold text-foreground text-xs block">{stat.formattedTime}</span>
                    <span className="text-[10px] font-bold text-primary block">({stat.percentage}%)</span>
                  </div>
                </div>
              </div>

              {/* Progress Bar Indicator */}
              <div className="h-2 w-full bg-muted/50 rounded-full overflow-hidden">
                <div
                  style={{ width: `${Math.max(4, stat.percentage)}%` }}
                  className={`h-full rounded-full transition-all duration-300 ${
                    isTopDept ? "bg-primary" : "bg-primary/70"
                  }`}
                />
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
