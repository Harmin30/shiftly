"use client";

import { useState } from "react";
import type { LeaveEntry } from "@/lib/store/types";
import { Palmtree, Calendar, FileText, Trash2, Edit3, X } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface LeaveDetailSheetProps {
  isOpen: boolean;
  onClose: () => void;
  leave?: LeaveEntry;
  onEdit: (leave: LeaveEntry) => void;
  onDelete: (leaveId: string) => void;
}

export function LeaveDetailSheet({
  isOpen,
  onClose,
  leave,
  onEdit,
  onDelete,
}: LeaveDetailSheetProps) {
  const [isConfirmDeleteOpen, setIsConfirmDeleteOpen] = useState<boolean>(false);

  if (!isOpen || !leave) return null;

  const dateStr = leave.startDate || leave.date || "";
  const dateObj = new Date(dateStr + "T00:00:00");
  const formattedDate = isNaN(dateObj.getTime())
    ? dateStr
    : new Intl.DateTimeFormat("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }).format(dateObj);

  const isHalfDay = leave.leaveType === "half" || leave.daysCount === 0.5;

  const handleDeleteConfirm = () => {
    onDelete(leave.id);
    setIsConfirmDeleteOpen(false);
    onClose();
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
        <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10">
          {/* Header */}
          <div className="flex items-start justify-between">
            <div className="space-y-0.5">
              <h3 className="text-xl font-black tracking-tight text-foreground flex items-center gap-2">
                <Palmtree className="h-5 w-5 text-purple-500 shrink-0" />
                <span>{formattedDate}</span>
              </h3>
              <p className="text-xs font-semibold text-muted-foreground">
                Leave Details
              </p>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Close"
              className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {/* Details Box */}
          <div className="p-4 rounded-2xl bg-purple-500/10 border border-purple-500/20 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-extrabold text-purple-700 dark:text-purple-300 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="h-4 w-4 shrink-0" />
                {isHalfDay ? "Half Day Leave" : "Full Day Leave"}
              </span>
              <span className="text-xs font-mono font-bold text-purple-700 dark:text-purple-300">
                {leave.daysCount} Day
              </span>
            </div>

            {leave.reason && (
              <div className="pt-2 border-t border-purple-500/20 space-y-1">
                <span className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground block">
                  Reason
                </span>
                <p className="text-xs text-foreground font-medium flex items-start gap-1.5">
                  <FileText className="h-3.5 w-3.5 text-purple-500 shrink-0 mt-0.5" />
                  <span>{leave.reason}</span>
                </p>
              </div>
            )}
          </div>

          {/* Action Buttons */}
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onClose();
                onEdit(leave);
              }}
              className="h-11 rounded-2xl font-bold border-border text-foreground hover:bg-muted text-xs gap-1.5 cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5 text-primary" />
              <span>Edit Leave</span>
            </Button>
            <Button
              type="button"
              onClick={() => setIsConfirmDeleteOpen(true)}
              className="h-11 rounded-2xl font-bold bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 border border-rose-500/30 text-xs gap-1.5 cursor-pointer shadow-2xs"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Leave</span>
            </Button>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {isConfirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in-0">
          <div className="w-full max-w-xs bg-card rounded-3xl border border-border p-5 space-y-4 shadow-2xl text-center animate-in zoom-in-95">
            <div className="h-10 w-10 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center mx-auto">
              <Trash2 className="h-5 w-5" />
            </div>
            <div className="space-y-1">
              <h4 className="text-base font-bold text-foreground">Remove Leave?</h4>
              <p className="text-xs text-muted-foreground">
                This leave entry will be permanently removed.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setIsConfirmDeleteOpen(false)}
                className="rounded-xl font-semibold border-border cursor-pointer text-xs"
              >
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleDeleteConfirm}
                className="rounded-xl font-bold bg-rose-600 hover:bg-rose-700 text-white cursor-pointer text-xs shadow-xs"
              >
                Remove
              </Button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
