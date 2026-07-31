"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { DepartmentItem } from "@/lib/store/types";
import { X, Play } from "lucide-react";

export interface StartShiftSheetProps {
  isOpen: boolean;
  onClose: () => void;
  departments: DepartmentItem[];
  onStart: (options: { department: string; expectedDurationHours: number }) => void;
}

const DURATION_CHIPS = [
  { label: "6h", value: 6 },
  { label: "8h", value: 8 },
  { label: "12h", value: 12 },
  { label: "24h", value: 24 },
];

export function StartShiftSheet({
  isOpen,
  onClose,
  departments,
  onStart,
}: StartShiftSheetProps) {
  const primaryDept =
    departments.find((d) => d.isPrimary)?.name ||
    departments[0]?.name ||
    "Emergency Medicine";

  const [selectedDepartment, setSelectedDepartment] = useState<string>(primaryDept);
  const [selectedDuration, setSelectedDuration] = useState<number>(12);

  // Sync default selection when dialog opens or departments change
  const [prevOpenState, setPrevOpenState] = useState({ isOpen, primaryDept });
  if (isOpen && (prevOpenState.isOpen !== isOpen || prevOpenState.primaryDept !== primaryDept)) {
    setPrevOpenState({ isOpen, primaryDept });
    setSelectedDepartment(primaryDept);
    setSelectedDuration(12);
  }

  if (!isOpen) return null;

  const handleStartShift = () => {
    onStart({
      department: selectedDepartment,
      expectedDurationHours: selectedDuration,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Start Shift</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Where are you working today? */}
        <div className="space-y-2">
          <label className="text-xs font-semibold text-muted-foreground">
            Where are you working today?
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
            {departments.map((dept) => {
              const isSelected = selectedDepartment === dept.name;
              return (
                <button
                  key={dept.id}
                  type="button"
                  onClick={() => setSelectedDepartment(dept.name)}
                  className={`p-3 rounded-2xl border text-xs font-semibold transition-all cursor-pointer text-left truncate flex items-center justify-between gap-1.5 ${
                    isSelected
                      ? "border-primary bg-primary/10 text-primary shadow-2xs"
                      : "border-border/60 bg-muted/30 text-foreground hover:bg-muted/60"
                  }`}
                >
                  <span className="truncate">{dept.name}</span>
                  {dept.isPrimary && (
                    <span className="text-[9px] font-bold px-1.5 py-0.2 rounded bg-primary/20 text-primary shrink-0">
                      Primary
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        {/* Expected Duration Chips */}
        <div className="space-y-2 pt-1">
          <label className="text-xs font-semibold text-muted-foreground">
            Expected Duration
          </label>
          <div className="grid grid-cols-4 gap-2">
            {DURATION_CHIPS.map((chip) => {
              const isSelected = selectedDuration === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => setSelectedDuration(chip.value)}
                  className={`py-2.5 px-3 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-2xs"
                      : "border-border/60 bg-muted/30 text-foreground hover:bg-muted/60"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Start Shift Action */}
        <div className="pt-2">
          <Button
            type="button"
            onClick={handleStartShift}
            className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Start Shift</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
