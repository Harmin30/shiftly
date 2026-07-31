"use client";

import { Activity } from "lucide-react";

export function EmptyActivityState() {
  return (
    <div className="py-12 px-4 text-center space-y-3 bg-card rounded-3xl border border-border/60 shadow-2xs">
      <div className="h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center mx-auto text-muted-foreground">
        <Activity className="h-6 w-6 text-primary" />
      </div>
      <div className="space-y-1">
        <h4 className="text-base font-bold text-foreground">
          No completed shifts yet.
        </h4>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto font-medium">
          Your completed shifts, working hours, and statistics will appear here automatically once you complete your work.
        </p>
      </div>
    </div>
  );
}
