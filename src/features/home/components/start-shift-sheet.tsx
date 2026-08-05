"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import type { DepartmentItem } from "@/lib/store/types";
import { X, Play, Minus, Plus } from "lucide-react";

export interface StartShiftSheetProps {
  isOpen: boolean;
  onClose: () => void;
  departments: DepartmentItem[];
  onStart: (options: { department: string; expectedDurationHours: number }) => void;
}

const PRESET_DURATIONS = [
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
  const [isCustomDuration, setIsCustomDuration] = useState<boolean>(false);
  const [customHours, setCustomHours] = useState<number>(10);
  const [presetDuration, setPresetDuration] = useState<number>(12);

  // Sync default selection when dialog opens or departments change
  const [prevOpenState, setPrevOpenState] = useState({ isOpen, primaryDept });
  if (isOpen && (prevOpenState.isOpen !== isOpen || prevOpenState.primaryDept !== primaryDept)) {
    setPrevOpenState({ isOpen, primaryDept });
    setSelectedDepartment(primaryDept);
    setIsCustomDuration(false);
    setPresetDuration(12);
    setCustomHours(10);
  }

  if (!isOpen) return null;

  const effectiveDuration = isCustomDuration ? customHours : presetDuration;

  const handleSelectPreset = (value: number) => {
    setIsCustomDuration(false);
    setPresetDuration(value);
  };

  const handleSelectCustom = () => {
    setIsCustomDuration(true);
  };

  const handleIncrementHours = () => {
    setCustomHours((prev) => prev + 1);
  };

  const handleDecrementHours = () => {
    setCustomHours((prev) => Math.max(1, prev - 1));
  };

  const handleStartShift = () => {
    onStart({
      department: selectedDepartment,
      expectedDurationHours: effectiveDuration,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <motion.div
        layout
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-5 sm:p-6 space-y-5 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-bold text-foreground">Start Shift</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0 transition-colors"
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
                      ? "border-primary bg-primary/10 text-primary shadow-2xs font-extrabold"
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

        {/* Expected Duration Chips (Presets + Custom) */}
        <div className="space-y-2 pt-1">
          <label className="text-xs font-semibold text-muted-foreground">
            Expected Duration
          </label>
          <div className="grid grid-cols-5 gap-1.5">
            {PRESET_DURATIONS.map((chip) => {
              const isSelected = !isCustomDuration && presetDuration === chip.value;
              return (
                <button
                  key={chip.value}
                  type="button"
                  onClick={() => handleSelectPreset(chip.value)}
                  className={`py-2.5 px-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center ${
                    isSelected
                      ? "border-primary bg-primary text-primary-foreground shadow-2xs font-black"
                      : "border-border/60 bg-muted/30 text-foreground hover:bg-muted/60"
                  }`}
                >
                  {chip.label}
                </button>
              );
            })}

            {/* + Custom Chip */}
            <button
              type="button"
              onClick={handleSelectCustom}
              className={`py-2.5 px-1.5 rounded-xl border text-xs font-bold transition-all cursor-pointer text-center truncate ${
                isCustomDuration
                  ? "border-primary bg-primary text-primary-foreground shadow-2xs font-black"
                  : "border-border/60 bg-muted/30 text-foreground hover:bg-muted/60"
              }`}
            >
              {isCustomDuration ? `${customHours}h` : "+ Custom"}
            </button>
          </div>

          {/* Smooth Inline Expansion for Stepper */}
          <AnimatePresence initial={false}>
            {isCustomDuration && (
              <motion.div
                key="custom-duration-stepper"
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: "auto" }}
                exit={{ opacity: 0, height: 0 }}
                transition={{ duration: 0.2, ease: "easeInOut" }}
                className="overflow-hidden pt-1.5"
              >
                <div className="flex items-center justify-between p-3 rounded-2xl bg-muted/40 border border-border/60">
                  <span className="text-xs font-bold text-foreground">Custom Hours</span>

                  <div className="flex items-center gap-3">
                    {/* Decrement Button */}
                    <button
                      type="button"
                      disabled={customHours <= 1}
                      onClick={handleDecrementHours}
                      aria-label="Decrease expected duration by 1 hour"
                      className="h-9 w-9 rounded-xl bg-card border border-border/80 flex items-center justify-center font-black text-foreground hover:bg-muted active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed cursor-pointer transition-all shadow-2xs"
                    >
                      <Minus className="h-4 w-4" />
                    </button>

                    {/* Value Display */}
                    <span className="text-sm font-black text-primary font-mono w-10 text-center">
                      {customHours} h
                    </span>

                    {/* Increment Button (Unrestricted by 24h UI cap) */}
                    <button
                      type="button"
                      onClick={handleIncrementHours}
                      aria-label="Increase expected duration by 1 hour"
                      className="h-9 w-9 rounded-xl bg-card border border-border/80 flex items-center justify-center font-black text-foreground hover:bg-muted active:scale-95 cursor-pointer transition-all shadow-2xs"
                    >
                      <Plus className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Dynamic Start Shift Action Button */}
        <div className="pt-2">
          <Button
            type="button"
            onClick={handleStartShift}
            className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2"
          >
            <Play className="h-5 w-5 fill-current" />
            <span>Start Shift • {effectiveDuration}h</span>
          </Button>
        </div>
      </motion.div>
    </div>
  );
}
