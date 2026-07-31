"use client";

import { Button } from "@/components/ui/button";
import { LogOut, Play } from "lucide-react";

export interface ActionPanelProps {
  status: "upcoming" | "active" | "on_break" | "completed" | "none";
  onCheckIn?: () => void;
  onCheckOut?: () => void;
  onStartShift?: () => void;
  onEndShift?: () => void;
}

export function ActionPanel({
  status,
  onCheckIn,
  onCheckOut,
  onStartShift,
  onEndShift,
}: ActionPanelProps) {
  const handleEnd = onEndShift || onCheckOut;
  const handleStart = onStartShift || onCheckIn;

  if (status === "upcoming") {
    return (
      <div className="pt-2">
        <Button
          size="lg"
          onClick={handleStart}
          className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2"
        >
          <Play className="h-5 w-5 fill-current" />
          <span>Start Shift</span>
        </Button>
      </div>
    );
  }

  if (status === "active") {
    return (
      <div className="pt-2">
        <Button
          size="lg"
          variant="destructive"
          onClick={handleEnd}
          className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2"
        >
          <LogOut className="h-5 w-5" />
          <span>End Shift</span>
        </Button>
      </div>
    );
  }

  return null;
}
