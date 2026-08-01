"use client";

import { Badge } from "@/components/ui/badge";
import { Clock, Coffee, AlertCircle } from "lucide-react";

export interface StatusBadgeProps {
  status: "upcoming" | "active" | "on_break" | "completed" | "missed" | "cancelled" | "none";
}

export function StatusBadge({ status }: StatusBadgeProps) {
  if (status === "active") {
    return (
      <Badge variant="secondary" className="gap-1.5 bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 text-xs font-semibold px-3 py-1 rounded-full">
        <span className="h-2 w-2 rounded-full bg-amber-500 animate-pulse" />
        <span>On Duty</span>
      </Badge>
    );
  }

  if (status === "on_break") {
    return (
      <Badge variant="secondary" className="gap-1.5 bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30 text-xs font-semibold px-3 py-1 rounded-full">
        <Coffee className="h-3.5 w-3.5" />
        <span>On Break</span>
      </Badge>
    );
  }

  if (status === "completed") {
    return (
      <span className="inline-flex items-center gap-1.5 bg-foreground text-background text-xs font-semibold px-3 py-1.5 rounded-full">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="12"
          height="12"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.75"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="shrink-0"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
        <span className="tracking-tight">Completed</span>
      </span>
    );
  }

  if (status === "missed") {
    return (
      <Badge variant="secondary" className="gap-1.5 bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 text-xs font-semibold px-3 py-1 rounded-full">
        <AlertCircle className="h-3.5 w-3.5 text-rose-500" />
        <span>Missed</span>
      </Badge>
    );
  }

  if (status === "upcoming") {
    return (
      <Badge variant="secondary" className="gap-1.5 bg-muted text-muted-foreground border-border text-xs font-semibold px-3 py-1 rounded-full">
        <Clock className="h-3.5 w-3.5" />
        <span>Scheduled</span>
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className="gap-1.5 bg-muted/60 text-muted-foreground border-border text-xs font-semibold px-3 py-1 rounded-full">
      <span>Free Today</span>
    </Badge>
  );
}
