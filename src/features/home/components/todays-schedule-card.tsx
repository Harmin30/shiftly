"use client";

import { useState, useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Calendar, Plus, Clock, Building2, CheckCircle2, ChevronDown, ChevronUp } from "lucide-react";
import type { PersonalShift } from "@/lib/store/types";
import { sortShiftsByDisplayPriority } from "@/features/shifts/utils/shift-ordering";
import { StatusBadge } from "./status-badge";
import { Button } from "@/components/ui/button";
import { ShiftTimingEngine } from "@/features/shifts/utils/shift-timing-engine";
import { formatHumanDurationFromSeconds } from "@/features/home/utils/time-utils";

export interface TodaysScheduleCardProps {
  shifts: PersonalShift[];
  todayIso: string;
  onAddShift: () => void;
  onStartShift: (id: string) => void;
  onEndShift: (id: string) => void;
}

const INITIAL_VISIBLE_COUNT = 5;

export function TodaysScheduleCard({
  shifts,
  todayIso,
  onAddShift,
  onStartShift,
  onEndShift,
}: TodaysScheduleCardProps) {
  const [isExpanded, setIsExpanded] = useState(false);

  // 1. Centralized Priority Sorting (Ongoing -> Upcoming -> Completed)
  const orderedShifts = useMemo(() => {
    return sortShiftsByDisplayPriority(shifts);
  }, [shifts]);

  // 2. Auto-collapse reset when data or active day changes
  // Uses React's recommended "adjusting state during render" pattern
  const currentResetKey = `${todayIso}|${shifts.length}`;
  const [prevResetKey, setPrevResetKey] = useState(currentResetKey);
  if (currentResetKey !== prevResetKey) {
    setPrevResetKey(currentResetKey);
    setIsExpanded(false);
  }

  if (orderedShifts.length === 0) {
    return null;
  }

  const hasMoreThanFive = orderedShifts.length > INITIAL_VISIBLE_COUNT;
  const remainingCount = orderedShifts.length - INITIAL_VISIBLE_COUNT;
  const visibleShifts = isExpanded
    ? orderedShifts
    : orderedShifts.slice(0, INITIAL_VISIBLE_COUNT);

  return (
    <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-4 shadow-sm transition-all">
      {/* Header Row */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-primary shrink-0" />
          <h3 className="text-sm font-bold text-foreground">Today&apos;s Schedule</h3>
          <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
            {orderedShifts.length} {orderedShifts.length === 1 ? "Shift" : "Shifts"}
          </span>
        </div>

        <Button
          size="sm"
          variant="outline"
          onClick={onAddShift}
          className="h-8 rounded-xl font-bold text-xs gap-1 cursor-pointer border-border/60 hover:bg-accent"
        >
          <Plus className="h-3.5 w-3.5" />
          <span>Add Shift</span>
        </Button>
      </div>

      {/* Shifts List Container */}
      <div className="space-y-3">
        <AnimatePresence initial={false}>
          {visibleShifts.map((s) => {
            const durationSec = ShiftTimingEngine.getWorkedDurationSeconds(s);
            const durationStr = formatHumanDurationFromSeconds(durationSec);

            return (
              <motion.div
                key={s.id}
                layout
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25, ease: "easeOut" }}
                className="p-4 rounded-2xl bg-card border border-border/80 space-y-3 shadow-2xs hover:shadow-xs transition-all"
              >
                {/* 1. Header: Shift Title & Hospital */}
                <div className="space-y-0.5">
                  <h4 className="text-sm font-bold text-foreground tracking-tight">
                    {s.shiftName || `${s.department} Shift`}
                  </h4>
                  <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium">
                    <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span className="truncate max-w-[240px] sm:max-w-md">{s.hospital}</span>
                  </div>
                </div>

                {/* 2. Metadata Block: Time & Duration */}
                <div className="flex items-center justify-between text-xs font-mono pt-2 border-t border-border/30">
                  <div className="flex items-center gap-1.5 text-foreground font-bold">
                    <Clock className="h-3.5 w-3.5 text-primary shrink-0" />
                    <span>
                      {s.actualStart || s.scheduledStart} → {s.actualEnd || s.scheduledEnd}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-muted-foreground font-semibold">
                    <span>Duration</span>
                    <span>•</span>
                    <span className="text-primary font-bold">{durationStr}</span>
                  </div>
                </div>

                {/* 3. Status Badge & Action Button Row */}
                <div className="flex items-center justify-between pt-1">
                  <StatusBadge status={s.status} size="sm" />

                  {s.status === "upcoming" && (
                    <Button
                      size="sm"
                      onClick={() => onStartShift(s.id)}
                      className="h-8 px-3.5 rounded-xl text-xs font-bold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer shadow-2xs transition-all active:scale-95"
                    >
                      Start Shift
                    </Button>
                  )}

                  {s.status === "active" && (
                    <Button
                      size="sm"
                      variant="destructive"
                      onClick={() => onEndShift(s.id)}
                      className="h-8 px-3.5 rounded-xl text-xs font-bold cursor-pointer shadow-2xs transition-all active:scale-95"
                    >
                      End Shift
                    </Button>
                  )}

                  {s.status === "completed" && (
                    <div className="flex items-center gap-1 text-xs font-bold text-emerald-600 dark:text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Shift Completed</span>
                    </div>
                  )}
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {/* Expand / Collapse Button Row */}
      {hasMoreThanFive && (
        <div className="pt-2 flex items-center justify-center border-t border-border/30">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setIsExpanded((prev) => !prev)}
            className="w-full h-9 rounded-xl text-xs font-bold text-primary hover:text-primary hover:bg-primary/10 gap-1.5 transition-all cursor-pointer"
          >
            {isExpanded ? (
              <>
                <span>Show Less</span>
                <ChevronUp className="h-4 w-4" />
              </>
            ) : (
              <>
                <span>View {remainingCount} More {remainingCount === 1 ? "Shift" : "Shifts"}</span>
                <ChevronDown className="h-4 w-4" />
              </>
            )}
          </Button>
        </div>
      )}
    </div>
  );
}
