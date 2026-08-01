"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { DepartmentSelector } from "@/components/ui/department-selector";
import type { PersonalShift, DepartmentItem } from "@/lib/store/types";
import { formatElapsedWorkedHours } from "@/lib/services/shift-reminder-service";
import { X, CheckCircle2, ArrowRightLeft } from "lucide-react";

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

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-border/40 pb-3.5">
          <div className="space-y-0.5">
            <div className="text-sm font-black text-primary tracking-tight">
              Shiftly
            </div>
            <div className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
              Mid-Shift Reminder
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

        {/* Conversational Prompt */}
        <div className="space-y-2 pt-1">
          <p className="text-sm font-medium text-muted-foreground">
            You&apos;ve been working for about <strong className="text-foreground font-bold">{elapsedHoursText}</strong>.
          </p>
          <h3 className="text-lg font-bold text-foreground leading-snug">
            Are you still working in <span className="text-primary font-extrabold">{shift.department}</span>?
          </h3>
        </div>

        {/* Change Department Selector Mode */}
        {isChangingDept ? (
          <div className="space-y-4 pt-1">
            <DepartmentSelector
              departments={departments}
              value={selectedDept}
              onChange={setSelectedDept}
              label="Select your current department"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <Button
                type="button"
                variant="outline"
                onClick={() => setIsChangingDept(false)}
                className="h-10 px-4 rounded-xl text-xs font-semibold cursor-pointer"
              >
                Back
              </Button>
              <Button
                type="button"
                onClick={handleConfirmTransfer}
                className="h-10 px-5 rounded-xl text-xs font-semibold bg-primary text-primary-foreground hover:bg-primary/90 cursor-pointer"
              >
                Update Department
              </Button>
            </div>
          </div>
        ) : (
          /* Action Options */
          <div className="space-y-2.5 pt-2">
            <Button
              type="button"
              onClick={handleConfirmYes}
              className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-sm cursor-pointer gap-2"
            >
              <CheckCircle2 className="h-4 w-4" />
              <span>Yes, still in {shift.department}</span>
            </Button>

            <Button
              type="button"
              variant="outline"
              onClick={() => setIsChangingDept(true)}
              className="w-full h-12 min-h-[48px] rounded-2xl font-semibold border-border/80 text-foreground hover:bg-muted/50 shadow-2xs transition-all active:scale-[0.98] text-sm cursor-pointer gap-2"
            >
              <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
              <span>Change Department</span>
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}
