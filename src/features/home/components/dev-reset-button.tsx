"use client";

import { RotateCcw } from "lucide-react";

export interface DevResetButtonProps {
  onReset: () => void;
}

export function DevResetButton({ onReset }: DevResetButtonProps) {
  // Only render in development mode
  if (process.env.NODE_ENV !== "development") {
    return null;
  }

  return (
    <div className="pt-6 pb-2 flex flex-col items-center justify-center gap-1.5 opacity-80 hover:opacity-100 transition-opacity">
      <span className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/60">
        Developer Tools
      </span>
      <button
        type="button"
        onClick={onReset}
        className="px-2.5 py-1 rounded-lg border border-dashed border-amber-500/30 bg-amber-500/5 text-amber-700 dark:text-amber-400 hover:bg-amber-500/10 text-[11px] font-medium flex items-center gap-1 transition-all cursor-pointer"
      >
        <RotateCcw className="h-3 w-3" />
        <span>Reset Shift</span>
      </button>
    </div>
  );
}
