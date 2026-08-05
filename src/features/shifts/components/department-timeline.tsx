"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { ChevronDown, GitCommit } from "lucide-react";
import type { PersonalShift } from "@/lib/store/types";
import { getDepartmentTimeline } from "@/features/activity/utils/activity-utils";
import { cn } from "@/lib/utils";

export interface DepartmentTimelineProps {
  shift: PersonalShift;
  defaultExpanded?: boolean;
  className?: string;
}

export function DepartmentTimeline({
  shift,
  defaultExpanded = false,
  className,
}: DepartmentTimelineProps) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  // Obtain timeline items using single source of truth
  const timeline = getDepartmentTimeline(shift);

  // If shift has no department transfers (1 or 0 departments), do NOT render section
  if (!timeline || timeline.length <= 1) {
    return null;
  }

  const changeCount = timeline.length;

  return (
    <div className={cn("pt-3 mt-3 border-t border-border/40 space-y-3", className)}>
      {/* Trigger Row */}
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation();
          setIsExpanded((prev) => !prev);
        }}
        className="w-full flex items-center justify-between text-xs font-semibold text-muted-foreground hover:text-foreground transition-colors cursor-pointer group py-0.5 select-none"
        aria-expanded={isExpanded}
        aria-label="Toggle department timeline"
      >
        <div className="flex items-center gap-1.5 font-bold text-foreground group-hover:text-primary transition-colors">
          <motion.div
            animate={{ rotate: isExpanded ? 180 : 0 }}
            transition={{ duration: 0.2, ease: "easeInOut" }}
            className="shrink-0"
          >
            <ChevronDown className="h-4 w-4 text-primary" />
          </motion.div>
          <span>Department Timeline</span>
        </div>

        <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0 font-mono">
          {changeCount} Changes
        </span>
      </button>

      {/* Collapsible Timeline Content */}
      <AnimatePresence initial={false}>
        {isExpanded && (
          <motion.div
            key="department-timeline-content"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="overflow-hidden"
          >
            <div className="pt-1 pb-1 space-y-3">
              {timeline.map((seg, idx) => (
                <div key={seg.id} className="relative">
                  {/* Dashed connector line between stacked segments */}
                  {idx > 0 && (
                    <div className="my-2 border-t border-dashed border-border/40" />
                  )}

                  <div className="flex items-start justify-between gap-3 text-xs">
                    <div className="space-y-1 min-w-0 flex-1">
                      <div className="flex items-center gap-1.5 font-bold text-foreground">
                        <GitCommit className="h-3.5 w-3.5 text-primary shrink-0" />
                        <span className="truncate">{seg.department}</span>
                      </div>
                      <p className="text-[11px] font-mono text-muted-foreground pl-5">
                        {seg.startTime} → {seg.endTime}
                      </p>
                    </div>

                    <div className="text-right shrink-0 pt-0.5">
                      <span className="text-xs font-mono font-extrabold text-primary bg-primary/5 px-2 py-0.5 rounded-md border border-primary/10">
                        {seg.formattedDuration}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
