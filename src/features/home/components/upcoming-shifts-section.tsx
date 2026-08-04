"use client";

import Link from "next/link";
import { ArrowRight, CalendarPlus } from "lucide-react";
import type { PersonalShift } from "@/lib/store/types";
import { StatusBadge } from "./status-badge";
import { Button } from "@/components/ui/button";

import { Skeleton } from "@/components/feedback/skeleton";

export interface UpcomingShiftsSectionProps {
  shifts: PersonalShift[];
  hasTodayShift: boolean;
  isLoading?: boolean;
}

function formatRelativeDate(targetDateStr: string): string {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const [y, m, d] = targetDateStr.split("-").map(Number);
  const target = new Date(y, m - 1, d);
  target.setHours(0, 0, 0, 0);

  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.round(diffTime / (1000 * 3600 * 24));

  if (diffDays === 1) return "Tomorrow";
  if (diffDays === 2) return "Day after tomorrow";

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  }).format(target);
}

export function UpcomingShiftsSection({ shifts, hasTodayShift, isLoading = false }: UpcomingShiftsSectionProps) {
  const todayIso = new Date().toISOString().split("T")[0];

  if (isLoading) {
    return (
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between px-1">
          <Skeleton className="h-5 w-32 rounded-md" />
          <Skeleton className="h-4 w-24 rounded-md" />
        </div>
        <div className="space-y-2.5">
          <Skeleton className="h-20 w-full rounded-2xl" />
          <Skeleton className="h-20 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  // Filter only future upcoming shifts chronologically
  const upcomingShifts = shifts
    .filter((s) => s.date > todayIso && s.status === "upcoming")
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(0, 3);

  // Rule 1: If today's shift exists AND no future shifts exist -> hide section completely
  if (hasTodayShift && upcomingShifts.length === 0) {
    return null;
  }

  // Rule 2: If today's shift does NOT exist AND no future shifts exist -> show encouraging empty state
  if (!hasTodayShift && upcomingShifts.length === 0) {
    return (
      <div className="space-y-3 pt-2">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-base font-bold text-foreground">Upcoming Shifts</h3>
          <Link
            href="/calendar"
            className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
          >
            <span>View Calendar</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="p-5 rounded-2xl bg-muted/30 border border-border/60 text-center space-y-3">
          <div className="space-y-1">
            <p className="text-sm font-bold text-foreground">No future shifts planned</p>
            <p className="text-xs text-muted-foreground">
              Schedule your next shift to stay organized.
            </p>
          </div>

          <Link href="/calendar">
            <Button
              size="sm"
              className="rounded-xl font-bold bg-primary text-primary-foreground text-xs gap-1.5 cursor-pointer shadow-xs"
            >
              <CalendarPlus className="h-4 w-4" />
              <span>Schedule Shift</span>
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3 pt-2">
      {/* Section Header */}
      <div className="flex items-center justify-between px-1">
        <h3 className="text-base font-bold text-foreground">Upcoming Shifts</h3>
        <Link
          href="/calendar"
          className="text-xs font-semibold text-primary hover:underline flex items-center gap-1 cursor-pointer"
        >
          <span>View Calendar</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Up to 3 Upcoming Shift Cards */}
      <div className="space-y-2.5">
        {upcomingShifts.map((shift) => {
          const dateLabel = formatRelativeDate(shift.date);

          return (
            <Link
              key={shift.id}
              href={`/calendar?date=${shift.date}`}
              className="block p-3.5 rounded-2xl bg-card border border-border/80 hover:border-primary/50 transition-all shadow-2xs hover:shadow-xs active:scale-[0.99] cursor-pointer space-y-1.5"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-primary tracking-tight">
                  {dateLabel}
                </span>
                <StatusBadge status="upcoming" />
              </div>

              <h4 className="text-sm font-bold text-foreground">
                {shift.shiftName || `${shift.department} Shift`}
              </h4>

              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span className="truncate font-medium">{shift.hospital}</span>
                <span>•</span>
                <span className="font-mono font-semibold shrink-0">
                  {shift.scheduledStart} – {shift.scheduledEnd}
                </span>
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
