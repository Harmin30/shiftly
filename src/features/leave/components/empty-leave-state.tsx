"use client";

import { Palmtree } from "lucide-react";

export function EmptyLeaveState() {
  return (
    <div className="py-12 px-4 rounded-3xl bg-card border border-border/60 text-center space-y-3">
      <div className="h-12 w-12 rounded-2xl bg-purple-500/10 text-purple-600 dark:text-purple-400 flex items-center justify-center mx-auto">
        <Palmtree className="h-6 w-6" />
      </div>
      <div className="space-y-1">
        <h4 className="text-base font-bold text-foreground">No leave planned</h4>
        <p className="text-xs text-muted-foreground max-w-xs mx-auto leading-relaxed">
          When you need a break, mark your leave directly from Calendar.
        </p>
      </div>
    </div>
  );
}
