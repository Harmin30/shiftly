"use client";

import { useState, useEffect } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { useWorkJournalStore, parseShiftStartMs } from "@/lib/store";
import { formatDeterministicDateLabel, formatDeterministicDateIso } from "@/lib/utils";
import type { ShiftMood } from "@/lib/store/types";

import { isReminderDue } from "@/lib/services/shift-reminder-service";
import { NotificationEventBus } from "@/lib/pwa/notification-event-bus";
import { useToast } from "@/components/ui/toast";
import {
  HomeHeader,
  PreviousShiftBanner,
  EmptyState,
  CurrentShift,
  UpcomingShiftsSection,
  DepartmentTransferDialog,
  StartShiftSheet,
  MoodSheet,
} from "@/features/home/components";

import { ScheduleShiftDialog } from "@/features/shifts/components";
import type { ShiftFormData } from "@/features/shifts/validators/shift-validator";
import { Palmtree, Plus, Calendar, CheckCircle2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/features/home/components/status-badge";
import { DeveloperTools } from "@/components/dev/developer-tools";


export default function HomePage() {
  const {
    data,
    isHydrated,
    startShift,
    endShift,
    saveShiftReflection,
    transferDepartment,
    confirmCurrentDepartment,
    addShift,
  } = useWorkJournalStore();
  const { toast } = useToast();
  const [, setTick] = useState<number>(0);
  const [isMoodSheetOpen, setIsMoodSheetOpen] = useState<boolean>(false);
  const [isStartShiftSheetOpen, setIsStartShiftSheetOpen] = useState<boolean>(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState<boolean>(false);
  const [isPreviousBannerDismissed, setIsPreviousBannerDismissed] = useState<boolean>(false);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState<boolean>(false);

  const todayIso = formatDeterministicDateIso(new Date());

  // Today's shifts sorted chronologically
  const todayShifts = data.shifts
    .filter((s) => s.date === todayIso)
    .sort((a, b) => parseShiftStartMs(a) - parseShiftStartMs(b));

  // Active shift (any date)
  const activeShift = data.shifts.find((s) => s.status === "active");
  const isMidShiftReminderDue = isReminderDue(activeShift);

  // Check for active shift left over from a previous day ("Forgot to End Shift")
  const previousActiveShift = data.shifts.find(
    (s) => s.status === "active" && s.date !== todayIso
  );

  // Next upcoming shift (today's upcoming or future dates)
  const nextShift = data.shifts
    .filter((s) => s.status === "upcoming")
    .sort((a, b) => parseShiftStartMs(a) - parseShiftStartMs(b))[0];

  const todayLeave = data.leaves.find(
    (l) => l.startDate === todayIso || l.endDate === todayIso || l.date === todayIso
  );

  // Check mid-shift reminder status & live timer tick (1 second interval)
  useEffect(() => {
    if (activeShift?.status !== "active") return;
    const interval = setInterval(() => {
      setTick((t) => t + 1);
      if (isReminderDue(activeShift)) {
        setIsTransferDialogOpen(true);
        NotificationEventBus.emit({
          version: 1,
          id: `shift-reminder-${activeShift.id}-${activeShift.reminderScheduledTime || Date.now()}`,
          type: "shift_reminder",
          shiftId: activeShift.id,
          title: "Halfway Through Your Shift",
          body: `You are halfway through your shift in ${activeShift.department}. Confirm your department or record a transfer.`,
          deepLink: "/home",
          tag: `shift-reminder-${activeShift.id}`,
          timestamp: new Date().toISOString(),
        });
      }
    }, 1000);
    return () => clearInterval(interval);
  }, [activeShift]);

  // Open transfer dialog automatically when reminder is due
  useEffect(() => {
    if (isMidShiftReminderDue && activeShift) {
      const timer = setTimeout(() => {
        setIsTransferDialogOpen(true);
      }, 0);
      NotificationEventBus.emit({
        version: 1,
        id: `shift-reminder-${activeShift.id}-${activeShift.reminderScheduledTime || activeShift.id}`,
        type: "shift_reminder",
        shiftId: activeShift.id,
        title: "Halfway Through Your Shift",
        body: `You are halfway through your shift in ${activeShift.department}. Confirm your department or record a transfer.`,
        deepLink: "/home",
        tag: `shift-reminder-${activeShift.id}`,
        timestamp: new Date().toISOString(),
      });
      return () => clearTimeout(timer);
    }
  }, [isMidShiftReminderDue, activeShift]);



  const handleConfirmTransferDialog = () => {
    if (activeShift?.id) {
      confirmCurrentDepartment(activeShift.id);
      toast("Department confirmed");
    }
    setIsTransferDialogOpen(false);
  };

  const handleTransferDepartmentDialog = (newDept: string) => {
    if (activeShift?.id) {
      transferDepartment(activeShift.id, newDept);
      toast(`Department updated to ${newDept}`);
    }
    setIsTransferDialogOpen(false);
  };

  const handleStartShift = (shiftId?: string) => {
    if (activeShift && shiftId && shiftId !== activeShift.id) {
      toast("Finish current active shift first.");
      return;
    }
    startShift(shiftId);
    toast("Shift started");
  };

  const handleConfirmStartShift = (options: { department: string; expectedDurationHours: number }) => {
    startShift(options);
    toast("Shift started");
  };

  const [endingShiftId, setEndingShiftId] = useState<string | undefined>(undefined);

  const handleEndShift = (shiftId?: string) => {
    const targetId = shiftId || activeShift?.id || todayShifts[0]?.id || previousActiveShift?.id;
    if (targetId) {
      setEndingShiftId(targetId);
      setIsMoodSheetOpen(true);
    }
  };

  const handleSaveMoodAndNotes = (mood: ShiftMood, notes?: string) => {
    const targetId = endingShiftId || activeShift?.id || todayShifts[0]?.id || previousActiveShift?.id || data.activeShiftId;
    if (targetId) {
      endShift(targetId);
      saveShiftReflection(targetId, mood, notes);
      toast("Shift completed");
      setEndingShiftId(undefined);
    }
  };


  const handleScheduleShiftSubmit = (formData: ShiftFormData) => {
    const dateObj = new Date(formData.date);
    const dateLabel = isNaN(dateObj.getTime())
      ? formData.date
      : formatDeterministicDateLabel(dateObj);

    addShift({
      date: formData.date,
      dateLabel,
      hospital: formData.hospital,
      department: formData.department,
      shiftType: formData.shiftType,
      shiftName: `${formData.shiftType.charAt(0).toUpperCase() + formData.shiftType.slice(1)} Shift`,
      scheduledStart: formData.scheduledStart,
      scheduledEnd: formData.scheduledEnd,
      status: "upcoming",
    });

    toast("Shift scheduled");
    setIsScheduleDialogOpen(false);
  };

  if (!isHydrated) {
    return (
      <AppShell>
        <div className="max-w-md mx-auto space-y-6 pt-4 px-1 animate-pulse">
          <div className="h-16 bg-muted/60 rounded-2xl w-3/4" />
          <div className="h-64 bg-muted/40 rounded-3xl" />
        </div>
      </AppShell>
    );
  }

  const primaryShift = activeShift || todayShifts.find((s) => s.status === "upcoming") || todayShifts[0];

  return (
    <AppShell>
      <div className="max-w-md md:max-w-3xl lg:max-w-6xl mx-auto space-y-6 pb-20 pt-2 transition-opacity duration-300">
        {/* Header Section */}
        <HomeHeader
          status={(activeShift?.status || "none") as "active" | "completed" | "upcoming" | "on_break" | "none"}
          doctorName={data.preferences?.userName}
        />

        {/* Previous Active Shift Warning Banner */}
        {previousActiveShift && !isPreviousBannerDismissed && (
          <PreviousShiftBanner
            shift={previousActiveShift}
            onEndPreviousShift={() => handleEndShift(previousActiveShift.id)}
            onDismiss={() => setIsPreviousBannerDismissed(true)}
          />
        )}

        {/* Responsive Workspace Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Primary Column: Today's Shift & Schedule */}
          <div className="lg:col-span-7 space-y-6">
            {todayLeave && !activeShift ? (
              <div className="rounded-3xl border border-purple-500/30 bg-purple-500/10 p-6 space-y-4 shadow-sm animate-in fade-in-0">
                <div className="flex items-center justify-between border-b border-purple-500/20 pb-3">
                  <span className="text-xs font-bold uppercase tracking-wider text-purple-700 dark:text-purple-300">
                    Today&apos;s Status
                  </span>
                  <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-purple-500/20 text-purple-700 dark:text-purple-300">
                    {todayLeave.leaveType === "half" ? "Half Day Leave" : "Full Day Leave"}
                  </span>
                </div>

                <div className="space-y-1">
                  <h3 className="text-2xl font-black text-foreground flex items-center gap-2">
                    <Palmtree className="h-6 w-6 text-purple-500 shrink-0" />
                    <span>Today is Leave</span>
                  </h3>
                  <p className="text-sm font-semibold text-muted-foreground">
                    Enjoy your day off{todayLeave.reason ? `: "${todayLeave.reason}"` : "."}
                  </p>
                </div>

                {nextShift && (
                  <div className="pt-3 border-t border-purple-500/20 flex items-center justify-between text-xs font-mono">
                    <span className="text-muted-foreground">Next Shift</span>
                    <span className="font-bold text-foreground">
                      {nextShift.dateLabel || nextShift.date} · {nextShift.scheduledStart}
                    </span>
                  </div>
                )}
              </div>
            ) : !primaryShift ? (
              <EmptyState onStartShift={() => setIsStartShiftSheetOpen(true)} />
            ) : (
              <CurrentShift
                shift={primaryShift}
                onStartShift={() => handleStartShift(primaryShift.id)}
                onEndShift={() => handleEndShift(primaryShift.id)}
                onCheckIn={() => handleStartShift(primaryShift.id)}
                onCheckOut={() => handleEndShift(primaryShift.id)}
                onOpenMoodSheet={() => setIsMoodSheetOpen(true)}
              />
            )}

            {/* Today's Schedule Section (Multi-Shift List) */}
            {todayShifts.length > 0 && (
              <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-4 shadow-sm">
                <div className="flex items-center justify-between border-b border-border/40 pb-3">
                  <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                    <Calendar className="h-4 w-4 text-primary" />
                    <span>Today&apos;s Schedule</span>
                  </h3>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => setIsScheduleDialogOpen(true)}
                    className="h-8 rounded-xl font-bold text-xs gap-1 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Shift</span>
                  </Button>
                </div>

                <div className="space-y-2.5">
                  {todayShifts.map((s) => (
                    <div
                      key={s.id}
                      className="p-3.5 rounded-2xl bg-muted/20 border border-border/40 flex items-center justify-between gap-3"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm text-foreground truncate">
                            {s.shiftName || `${s.department} Shift`}
                          </span>
                          <StatusBadge status={s.status} />
                        </div>
                        <div className="flex items-center gap-2 text-xs text-muted-foreground font-mono">
                          <span>{s.scheduledStart} – {s.scheduledEnd}</span>
                          <span>•</span>
                          <span className="truncate">{s.hospital}</span>
                        </div>
                      </div>

                      {s.status === "upcoming" && (
                        <Button
                          size="sm"
                          onClick={() => handleStartShift(s.id)}
                          className="h-8 rounded-xl text-xs font-bold bg-primary text-primary-foreground shrink-0 cursor-pointer"
                        >
                          Start Shift
                        </Button>
                      )}

                      {s.status === "active" && (
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => handleEndShift(s.id)}
                          className="h-8 rounded-xl text-xs font-bold shrink-0 cursor-pointer"
                        >
                          End Shift
                        </Button>
                      )}

                      {s.status === "completed" && (
                        <div className="flex items-center gap-1 text-xs font-bold text-emerald-500 shrink-0">
                          <CheckCircle2 className="h-4 w-4" />
                          <span>Done</span>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Secondary Column: Upcoming Shifts Section */}
          <div className="lg:col-span-5 space-y-6">
            <UpcomingShiftsSection shifts={data.shifts} hasTodayShift={todayShifts.length > 0} />
          </div>
        </div>

        {/* Developer Tools Panel */}
        <DeveloperTools />

        {/* Mid-Shift Transfer Reminder Bottom Sheet */}
        {activeShift && (
          <DepartmentTransferDialog
            isOpen={isTransferDialogOpen}
            onClose={() => setIsTransferDialogOpen(false)}
            shift={activeShift}
            departments={data.preferences?.departments || []}
            onConfirm={handleConfirmTransferDialog}
            onTransfer={handleTransferDepartmentDialog}
          />
        )}

        {/* Unplanned Start Shift Bottom Sheet */}
        <StartShiftSheet
          isOpen={isStartShiftSheetOpen}
          onClose={() => setIsStartShiftSheetOpen(false)}
          departments={data.preferences?.departments || []}
          onStart={handleConfirmStartShift}
        />

        {/* Mood Reflection Bottom Sheet */}
        <MoodSheet
          isOpen={isMoodSheetOpen}
          onClose={() => {
            setIsMoodSheetOpen(false);
            setEndingShiftId(undefined);
          }}
          shift={data.shifts.find((s) => s.id === endingShiftId) || activeShift}
          onSave={handleSaveMoodAndNotes}
        />


        {/* Schedule Shift Dialog Modal */}

        <ScheduleShiftDialog
          isOpen={isScheduleDialogOpen}
          onClose={() => setIsScheduleDialogOpen(false)}
          onSchedule={handleScheduleShiftSubmit}
          existingShifts={data.shifts}
          defaultHospital={data.preferences?.preferredHospital}
          defaultDepartment={data.preferences?.departments?.find((d) => d.isPrimary)?.name}
          departments={data.preferences?.departments || []}
          defaultDate={todayIso}
        />
      </div>
    </AppShell>
  );
}
