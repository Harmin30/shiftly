"use client";

import { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Button } from "@/components/ui/button";
import { DepartmentSelector } from "@/components/ui/department-selector";
import type { PersonalShift, DepartmentItem } from "@/lib/store/types";
import { formatElapsedWorkedHours } from "@/lib/services/shift-reminder-service";
import { X, CheckCircle2, ArrowRightLeft, ArrowLeft, Building2 } from "lucide-react";

export interface DepartmentTransferDialogProps {
  isOpen: boolean;
  onClose: () => void;
  shift: PersonalShift;
  departments: DepartmentItem[];
  onConfirm: () => void;
  onTransfer: (newDepartment: string) => void;
}

export function DepartmentTransferDialog({
  isOpen,
  onClose,
  shift,
  departments,
  onConfirm,
  onTransfer,
}: DepartmentTransferDialogProps) {
  const [isChangingDept, setIsChangingDept] = useState(false);
  const [selectedDept, setSelectedDept] = useState(shift.department);

  if (!isOpen) return null;

  const elapsedHoursText = formatElapsedWorkedHours(shift);

  const handleConfirmYes = () => {
    onConfirm();
    onClose();
  };

  const handleConfirmTransfer = () => {
    if (selectedDept && selectedDept !== shift.department) {
      onTransfer(selectedDept);
    } else {
      onConfirm();
    }
    onClose();
  };

  const handleCancelInline = () => {
    setSelectedDept(shift.department);
    setIsChangingDept(false);
  };

  const isSelectedDifferent = selectedDept && selectedDept !== shift.department;
  const dynamicButtonText = isSelectedDifferent
    ? `Move to ${selectedDept}`
    : `Continue in ${shift.department}`;

  const isFewDepartments = departments.length > 0 && departments.length <= 6;

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <motion.div
        layout
        transition={{ duration: 0.25, ease: "easeInOut" }}
        className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-5 sm:p-6 space-y-4 shadow-2xl overflow-hidden"
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/40 pb-3">
          <div className="flex items-center gap-2">
            {isChangingDept && (
              <button
                type="button"
                onClick={handleCancelInline}
                aria-label="Back to reminder prompt"
                className="h-8 w-8 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0 transition-colors mr-1"
              >
                <ArrowLeft className="h-4 w-4" />
              </button>
            )}
            <div className="space-y-0.5">
              <div className="text-xs font-black text-primary tracking-tight">
                Shiftly
              </div>
              <div className="text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground">
                MID-SHIFT REMINDER
              </div>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="h-8 w-8 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Inline Smooth State Switcher */}
        <AnimatePresence mode="wait" initial={false}>
          {!isChangingDept ? (
            /* STEP 1: INITIAL REMINDER PROMPT */
            <motion.div
              key="initial-reminder-prompt"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="space-y-4 pt-1"
            >
              <div className="space-y-1.5">
                <p className="text-xs sm:text-sm font-medium text-muted-foreground">
                  You&apos;ve been working for <strong className="text-foreground font-bold">{elapsedHoursText}</strong>.
                </p>
                <h3 className="text-base sm:text-lg font-bold text-foreground leading-snug">
                  Still working in <span className="text-primary font-extrabold">{shift.department}</span>?
                </h3>
              </div>

              {/* Action Buttons */}
              <div className="space-y-2 pt-1">
                <Button
                  type="button"
                  onClick={handleConfirmYes}
                  className="w-full h-11 min-h-[44px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-xs sm:text-sm cursor-pointer gap-2"
                >
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Continue in {shift.department}</span>
                </Button>

                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsChangingDept(true)}
                  className="w-full h-11 min-h-[44px] rounded-2xl font-semibold border-border/80 text-foreground hover:bg-muted/50 shadow-2xs transition-all active:scale-[0.98] text-xs sm:text-sm cursor-pointer gap-2"
                >
                  <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                  <span>Change Department</span>
                </Button>
              </div>
            </motion.div>
          ) : (
            /* STEP 2 & 3: INLINE EXPANDED DEPARTMENT SELECTION */
            <motion.div
              key="inline-department-selection"
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -6 }}
              transition={{ duration: 0.2, ease: "easeInOut" }}
              className="space-y-4 pt-1"
            >
              <div className="space-y-0.5">
                <h3 className="text-base font-bold text-foreground">
                  Select Department
                </h3>
                <p className="text-xs font-semibold text-muted-foreground">
                  Current: <span className="text-primary font-bold">{shift.department}</span>
                </p>
              </div>

              {/* Radio-Style Selectable Rows for Few Departments, or Searchable Selector for Many */}
              {isFewDepartments ? (
                <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5">
                  {departments.map((dept) => {
                    const isSelected = selectedDept === dept.name;
                    return (
                      <button
                        key={dept.id || dept.name}
                        type="button"
                        onClick={() => setSelectedDept(dept.name)}
                        className={`w-full min-h-[44px] px-3.5 py-2.5 rounded-2xl border text-xs sm:text-sm font-semibold flex items-center justify-between transition-all cursor-pointer text-left ${
                          isSelected
                            ? "bg-primary/10 border-primary text-primary shadow-2xs font-extrabold"
                            : "bg-background border-border/60 text-foreground hover:bg-muted/50"
                        }`}
                      >
                        <div className="flex items-center gap-3">
                          <div
                            className={`h-4.5 w-4.5 rounded-full border-2 flex items-center justify-center transition-all ${
                              isSelected
                                ? "border-primary bg-primary"
                                : "border-muted-foreground/40 bg-background"
                            }`}
                          >
                            {isSelected && (
                              <div className="h-1.5 w-1.5 rounded-full bg-primary-foreground" />
                            )}
                          </div>
                          <span>{dept.name}</span>
                        </div>
                        {dept.isPrimary && (
                          <span className="text-[10px] font-extrabold px-2 py-0.5 rounded-full bg-primary/15 text-primary">
                            Primary
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <DepartmentSelector
                  departments={departments}
                  value={selectedDept}
                  onChange={setSelectedDept}
                  label="Available Departments"
                />
              )}

              {/* Dynamic Action Buttons */}
              <div className="space-y-2 pt-2">
                <Button
                  type="button"
                  onClick={handleConfirmTransfer}
                  className="w-full h-11 min-h-[44px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-xs sm:text-sm cursor-pointer gap-2"
                >
                  <Building2 className="h-4 w-4" />
                  <span>{dynamicButtonText}</span>
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  onClick={handleCancelInline}
                  className="w-full h-10 rounded-2xl text-xs font-semibold hover:bg-muted/60 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  Cancel
                </Button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}
