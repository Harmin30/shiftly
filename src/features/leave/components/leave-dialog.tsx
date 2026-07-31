"use client";

import { useState } from "react";
import type { LeaveEntry, LeaveType } from "@/lib/store/types";
import { Calendar, Palmtree, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Portal } from "@/components/ui/portal";

export interface LeaveDialogProps {
  isOpen: boolean;
  onClose: () => void;
  initialLeave?: LeaveEntry;
  defaultDate?: string; // ISO string "YYYY-MM-DD"
  onSave: (data: { date: string; leaveType: LeaveType; reason?: string; daysCount: number }) => void;
}

export function LeaveDialog({
  isOpen,
  onClose,
  initialLeave,
  defaultDate,
  onSave,
}: LeaveDialogProps) {
  const [date, setDate] = useState<string>("");
  const [leaveType, setLeaveType] = useState<LeaveType>("full");
  const [reason, setReason] = useState<string>("");

  const [prevProps, setPrevProps] = useState<{ isOpen: boolean; initialLeave?: LeaveEntry; defaultDate?: string }>({
    isOpen: false,
    initialLeave,
    defaultDate,
  });

  if (
    isOpen &&
    (!prevProps.isOpen ||
      prevProps.initialLeave !== initialLeave ||
      prevProps.defaultDate !== defaultDate)
  ) {
    setPrevProps({ isOpen, initialLeave, defaultDate });
    if (initialLeave) {
      setDate(initialLeave.startDate || initialLeave.date || "");
      setLeaveType(initialLeave.leaveType === "half" ? "half" : "full");
      setReason(initialLeave.reason || "");
    } else {
      setDate(defaultDate || new Date().toISOString().split("T")[0]);
      setLeaveType("full");
      setReason("");
    }
  }

  if (!isOpen && prevProps.isOpen) {
    setPrevProps({ isOpen: false, initialLeave, defaultDate });
  }

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;
    onSave({
      date,
      leaveType,
      reason: reason.trim() || undefined,
      daysCount: leaveType === "half" ? 0.5 : 1,
    });
    onClose();
  };

  return (
    <Portal>
      <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10">
        {/* Header */}
        <div className="flex items-start justify-between">
          <div className="space-y-0.5">
            <h3 className="text-xl font-black tracking-tight text-foreground flex items-center gap-2">
              <Palmtree className="h-5 w-5 text-purple-500 shrink-0" />
              <span>{initialLeave ? "Edit Leave" : "Mark Leave"}</span>
            </h3>
            <p className="text-xs font-semibold text-muted-foreground">
              Select date and type to take time off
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

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Date Picker */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-primary" />
              <span>Date</span>
            </label>
            <Input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="h-11 rounded-xl font-mono text-sm font-semibold"
            />
          </div>

          {/* Leave Type Selector */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-muted-foreground">
              Leave Duration
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setLeaveType("full")}
                className={`py-3 px-4 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  leaveType === "full"
                    ? "bg-purple-600 border-purple-600 text-white shadow-sm"
                    : "bg-muted/40 border-border text-foreground/80 hover:bg-muted hover:text-foreground font-bold"
                }`}
              >
                <span>Full Day (1.0)</span>
              </button>
              <button
                type="button"
                onClick={() => setLeaveType("half")}
                className={`py-3 px-4 rounded-xl border text-xs font-extrabold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  leaveType === "half"
                    ? "bg-purple-600 border-purple-600 text-white shadow-sm"
                    : "bg-muted/40 border-border text-foreground/80 hover:bg-muted hover:text-foreground font-bold"
                }`}
              >
                <span>Half Day (0.5)</span>
              </button>
            </div>
          </div>

          {/* Reason (Optional) */}
          <div className="space-y-1">
            <label className="text-xs font-bold text-muted-foreground">
              Reason <span className="font-normal text-muted-foreground/60">(Optional)</span>
            </label>
            <Input
              type="text"
              placeholder="e.g. Family Function, Rest Day..."
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              className="h-11 rounded-xl text-xs font-medium"
            />
          </div>

          {/* Actions */}
          <div className="grid grid-cols-2 gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              className="h-11 rounded-2xl font-bold border-border cursor-pointer text-xs"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              className="h-11 rounded-2xl font-bold bg-purple-600 hover:bg-purple-700 text-white text-xs cursor-pointer shadow-xs"
            >
              Save Leave
            </Button>
          </div>
        </form>
      </div>
    </div>
    </Portal>
  );
}
