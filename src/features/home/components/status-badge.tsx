"use client";

import { Badge } from "@/components/ui/badge";
import { Clock, Coffee, AlertCircle } from "lucide-react";

export interface StatusBadgeProps {
  status: "upcoming" | "active" | "on_break" | "completed" | "missed" | "cancelled" | "none";
  size?: "default" | "sm";
}

export function StatusBadge({ status, size = "default" }: StatusBadgeProps) {
  const isSm = size === "sm";
  const sizeClasses = isSm ? "text-[10px] px-2.5 py-0.5 gap-1" : "text-xs px-3 py-1 gap-1.5";
  const iconSizeClass = isSm ? "h-3 w-3" : "h-3.5 w-3.5";

  if (status === "active") {
    return (
      <Badge variant="secondary" className={`${sizeClasses} bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30 font-semibold rounded-full`}>
        <span className={`${isSm ? "h-1.5 w-1.5" : "h-2 w-2"} rounded-full bg-amber-500 animate-pulse`} />
        <span>On Duty</span>
      </Badge>
    );
  }

  if (status === "on_break") {
    return (
      <Badge variant="secondary" className={`${sizeClasses} bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30 font-semibold rounded-full`}>
        <Coffee className={iconSizeClass} />
        <span>On Break</span>
      </Badge>
    );
  }

  if (status === "completed") {
    return (
      <span className={`inline-flex items-center ${isSm ? "text-[10px] px-2.5 py-0.5 gap-1" : "text-xs px-3 py-1.5 gap-1.5"} bg-foreground text-background font-semibold rounded-full`}>
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width={isSm ? "10" : "12"}
          height={isSm ? "10" : "12"}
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
      <Badge variant="secondary" className={`${sizeClasses} bg-rose-500/15 text-rose-700 dark:text-rose-300 border-rose-500/30 font-semibold rounded-full`}>
        <AlertCircle className={`${iconSizeClass} text-rose-500`} />
        <span>Missed</span>
      </Badge>
    );
  }

  if (status === "upcoming") {
    return (
      <Badge variant="secondary" className={`${sizeClasses} bg-muted text-muted-foreground border-border font-semibold rounded-full`}>
        <Clock className={iconSizeClass} />
        <span>Scheduled</span>
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className={`${sizeClasses} bg-muted/60 text-muted-foreground border-border font-semibold rounded-full`}>
      <span>Free Today</span>
    </Badge>
  );
}
