"use client";

import { useState, useEffect } from "react";
import { useWorkJournalStore } from "@/lib/store";
import { isReminderDue } from "@/lib/services/shift-reminder-service";
import { DepartmentTransferDialog } from "@/features/home/components/department-transfer-dialog";
import {
  ChevronDown,
  ChevronUp,
  Zap,
  RotateCcw,
  Bell,
  Clock,
  Stethoscope,
} from "lucide-react";

const isDev =
  process.env.NODE_ENV === "development" ||
  process.env.NEXT_PUBLIC_ENABLE_DEV_TOOLS === "true";

function formatWorkedTime(actualStart?: string): string {
  if (!actualStart) return "0h 00m";
  const startMs = new Date(actualStart).getTime();
  if (isNaN(startMs)) return "0h 00m";
  const elapsedMs = Math.max(0, Date.now() - startMs);
  const totalMins = Math.floor(elapsedMs / (60 * 1000));
  const h = Math.floor(totalMins / 60);
  const m = totalMins % 60;
  return `${h}h ${String(m).padStart(2, "0")}m`;
}

function formatTime(isoString?: string): string {
  if (!isoString) return "—";
  const d = new Date(isoString);
  if (isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit", hour12: true });
}

export function DeveloperTools() {
  const {
    data,
    confirmCurrentDepartment,
    transferDepartment,
    devTriggerReminder,
    devFastForwardReminder,
    devResetReminder,
    resetTodayShift,
  } = useWorkJournalStore();

  const [isOpen, setIsOpen] = useState(false);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isDev || !isMounted) return null;

  const activeShift = data.shifts.find((s) => s.status === "active");


  const reminderDue = isReminderDue(activeShift);

  const reminderStatusLabel = (() => {
    if (!activeShift?.reminderScheduledTime) return "Not set";
    if (activeShift.lastReminderResponse === "confirmed") return "Confirmed";
    if (activeShift.lastReminderResponse === "transferred") return "Transferred";
    if (reminderDue) return "Due now";
    return "Waiting";
  })();

  const reminderStatusColor = (() => {
    if (!activeShift?.reminderScheduledTime) return "text-muted-foreground";
    if (activeShift.lastReminderResponse) return "text-emerald-500";
    if (reminderDue) return "text-amber-500";
    return "text-sky-500";
  })();

  const handleTriggerReminder = () => {
    if (!activeShift) return;
    devTriggerReminder(activeShift.id);
    setIsTransferDialogOpen(true);
  };

  const handleFastForward = () => {
    if (!activeShift) return;
    devFastForwardReminder(activeShift.id);
  };

  const handleResetReminder = () => {
    if (!activeShift) return;
    devResetReminder(activeShift.id);
  };

  const handleConfirmDept = () => {
    if (activeShift) {
      confirmCurrentDepartment(activeShift.id);
    }
    setIsTransferDialogOpen(false);
  };

  const handleTransferDept = (newDept: string) => {
    if (activeShift) {
      transferDepartment(activeShift.id, newDept);
    }
    setIsTransferDialogOpen(false);
  };

  return (
    <>
      <div className="mt-6 border border-dashed border-amber-400/30 rounded-2xl bg-amber-500/[0.03] overflow-hidden">
        {/* Header / Toggle */}
        <button
          type="button"
          onClick={() => setIsOpen((v) => !v)}
          className="w-full flex items-center justify-between px-4 py-3 cursor-pointer group"
        >
          <div className="flex items-center gap-2">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-amber-600/70 dark:text-amber-400/70">
              Developer Tools
            </span>
            <span className="text-[9px] font-mono bg-amber-400/10 text-amber-600/60 dark:text-amber-400/60 px-1.5 py-0.5 rounded-md">
              DEV ONLY
            </span>
          </div>
          {isOpen ? (
            <ChevronUp className="h-3.5 w-3.5 text-amber-500/50" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5 text-amber-500/50" />
          )}
        </button>

        {/* Collapsible Body */}
        {isOpen && (
          <div className="px-4 pb-4 space-y-4 border-t border-dashed border-amber-400/20 pt-3">

            {/* No Active Shift Message */}
            {!activeShift ? (
              <p className="text-[11px] text-muted-foreground/60 text-center py-3 font-mono">
                No active shift. Start a shift to test reminder tools.
              </p>
            ) : (
              <>
                {/* Reminder Status Grid */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/50 mb-2">
                    Reminder State
                  </p>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-xl bg-card border border-border/40 px-3 py-2">
                      <p className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-wider mb-0.5">Scheduled</p>
                      <p className="text-xs font-semibold text-foreground">
                        {formatTime(activeShift.reminderScheduledTime)}
                      </p>
                    </div>
                    <div className="rounded-xl bg-card border border-border/40 px-3 py-2">
                      <p className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-wider mb-0.5">Status</p>
                      <p className={`text-xs font-semibold ${reminderStatusColor}`}>
                        {reminderStatusLabel}
                      </p>
                    </div>
                    <div className="rounded-xl bg-card border border-border/40 px-3 py-2">
                      <p className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-wider mb-0.5">Due Now</p>
                      <p className={`text-xs font-semibold ${reminderDue ? "text-amber-500" : "text-muted-foreground"}`}>
                        {reminderDue ? "Yes" : "No"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-card border border-border/40 px-3 py-2">
                      <p className="text-[9px] font-mono text-muted-foreground/50 uppercase tracking-wider mb-0.5">Answered</p>
                      <p className="text-xs font-semibold text-foreground">
                        {activeShift.lastReminderResponse
                          ? activeShift.lastReminderResponse.charAt(0).toUpperCase() + activeShift.lastReminderResponse.slice(1)
                          : "Pending"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-amber-400/15" />

                {/* Action Buttons */}
                <div className="space-y-2">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/50">
                    Actions
                  </p>
                  <button
                    type="button"
                    onClick={handleTriggerReminder}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-amber-400/30 bg-amber-400/5 hover:bg-amber-400/10 text-amber-700 dark:text-amber-400 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <Bell className="h-3.5 w-3.5 shrink-0" />
                    <span>Trigger Reminder</span>
                    <span className="ml-auto text-[9px] font-mono opacity-50">UI test</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleFastForward}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-sky-400/30 bg-sky-400/5 hover:bg-sky-400/10 text-sky-700 dark:text-sky-400 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <Zap className="h-3.5 w-3.5 shrink-0" />
                    <span>Fast Forward</span>
                    <span className="ml-auto text-[9px] font-mono opacity-50">real engine</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetReminder}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-rose-400/30 bg-rose-400/5 hover:bg-rose-400/10 text-rose-700 dark:text-rose-400 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>Reset Reminder</span>
                    <span className="ml-auto text-[9px] font-mono opacity-50">re-test</span>
                  </button>
                  <button
                    type="button"
                    onClick={resetTodayShift}
                    className="w-full flex items-center gap-2 px-3 py-2.5 rounded-xl border border-dashed border-rose-600/20 bg-rose-600/5 hover:bg-rose-600/10 text-rose-800 dark:text-rose-500 text-xs font-semibold transition-all cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 shrink-0" />
                    <span>Reset Shift</span>
                    <span className="ml-auto text-[9px] font-mono opacity-50">delete</span>
                  </button>
                </div>

                {/* Divider */}
                <div className="border-t border-dashed border-amber-400/15" />

                {/* Active Shift Summary */}
                <div className="space-y-1.5">
                  <p className="text-[10px] font-mono uppercase tracking-wider text-muted-foreground/50">
                    Active Shift
                  </p>
                  <div className="rounded-xl bg-card border border-border/40 px-3 py-2.5 space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Stethoscope className="h-3 w-3" /> Department
                      </span>
                      <span className="text-xs font-semibold text-foreground">{activeShift.department}</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Clock className="h-3 w-3" /> Expected
                      </span>
                      <span className="text-xs font-semibold text-foreground">{activeShift.expectedDurationHours ?? 12}h</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                        <Zap className="h-3 w-3" /> Worked
                      </span>
                      <span className="text-xs font-semibold text-foreground">{formatWorkedTime(activeShift.actualStart)}</span>
                    </div>
                    {activeShift.segments && activeShift.segments.length > 1 && (
                      <div className="pt-1 border-t border-border/30 space-y-1">
                        <p className="text-[9px] font-mono text-muted-foreground/50">Segments</p>
                        {activeShift.segments.map((seg, i) => (
                          <div key={seg.id} className="flex items-center justify-between text-[10px]">
                            <span className="text-muted-foreground">{i + 1}. {seg.department}</span>
                            <span className="text-muted-foreground/60">
                              {formatTime(seg.startTime)} → {seg.endTime ? formatTime(seg.endTime) : "active"}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>

      {/* Department Transfer Dialog for UI testing */}
      {activeShift && (
        <DepartmentTransferDialog
          isOpen={isTransferDialogOpen}
          onClose={() => setIsTransferDialogOpen(false)}
          shift={activeShift}
          departments={data.preferences?.departments || []}
          onConfirm={handleConfirmDept}
          onTransfer={handleTransferDept}
        />
      )}
    </>
  );
}
