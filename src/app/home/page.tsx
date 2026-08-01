"use client";

import { useState, useEffect } from "react";
import { AppShell } from "@/components/layout/app-shell";
import {
  HomeHeader,
  CurrentShift,
  EmptyState,
  MoodSheet,
  StartShiftSheet,
  DepartmentTransferDialog,
  PreviousShiftBanner,
  UpcomingShiftsSection,
} from "@/features/home/components";
import { DeveloperTools } from "@/components/dev/developer-tools";
import { ScheduleShiftDialog } from "@/features/shifts/components";
import type { ShiftFormData } from "@/features/shifts/validators/shift-validator";
import { useWorkJournalStore } from "@/lib/store";
import type { ShiftMood } from "@/lib/store/types";
import { formatDeterministicDateLabel } from "@/lib/utils";
import { isReminderDue } from "@/lib/services/shift-reminder-service";
import { NotificationEventBus } from "@/lib/pwa/notification-event-bus";


import { Palmtree } from "lucide-react";
import { useToast } from "@/components/ui/toast";

export default function HomePage() {
  const { toast } = useToast();
  const {
    data,
    todayShift,
    previousActiveShift,
    isHydrated,
    startShift,
    endShift,
    confirmCurrentDepartment,
    transferDepartment,
    saveShiftReflection,
    addShift,
  } = useWorkJournalStore();
  const [, setTick] = useState<number>(0);
  const [isMoodSheetOpen, setIsMoodSheetOpen] = useState<boolean>(false);
  const [isStartShiftSheetOpen, setIsStartShiftSheetOpen] = useState<boolean>(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState<boolean>(false);
  const [isPreviousBannerDismissed, setIsPreviousBannerDismissed] = useState<boolean>(false);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState<boolean>(false);

  const todayIso = new Date().toISOString().split("T")[0];
  const todayLeave = data.leaves.find(
    (l) => l.startDate === todayIso || l.endDate === todayIso || l.date === todayIso
  );

  const activeShift = todayShift?.status === "active" ? todayShift : previousActiveShift;
  const isMidShiftReminderDue = isReminderDue(activeShift);

  const nextShift = data.shifts
    .filter((s) => s.date > todayIso && (s.status === "upcoming" || s.status === "active"))
    .sort((a, b) => a.date.localeCompare(b.date))[0];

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

  // Open transfer dialog automatically when reminder is due on render
  const [prevReminderDue, setPrevReminderDue] = useState(isMidShiftReminderDue);
  if (isMidShiftReminderDue && !prevReminderDue) {
    setPrevReminderDue(true);
    setIsTransferDialogOpen(true);
    if (activeShift) {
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
  }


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

  const handleStartShift = () => {
    if (todayShift && todayShift.status !== "completed") {
      // Scenario A: Today's planned shift exists -> Start immediately with zero dialog
      startShift();
      toast("Shift started");
    } else {
      // Scenario B: No planned shift -> Open tiny bottom sheet
      setIsStartShiftSheetOpen(true);
    }
  };

  const handleConfirmStartShift = (options: { department: string; expectedDurationHours: number }) => {
    startShift(options);
    toast("Shift started");
  };

  const handleEndShift = (shiftId?: string) => {
    const targetId = shiftId || todayShift?.id || previousActiveShift?.id;
    if (targetId) {
      endShift(targetId);
      setIsMoodSheetOpen(true);
    }
  };

  const handleSaveMoodAndNotes = (mood: ShiftMood, notes?: string) => {
    const targetId = todayShift?.id || previousActiveShift?.id || data.activeShiftId;
    if (targetId) {
      saveShiftReflection(targetId, mood, notes);
      toast("Shift completed");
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

  return (
    <AppShell>
      <div className="max-w-md md:max-w-3xl lg:max-w-6xl mx-auto space-y-6 pb-20 pt-2 transition-opacity duration-300">
        {/* Header Section */}
        <HomeHeader
          status={(todayShift?.status || "none") as "active" | "completed" | "upcoming" | "on_break" | "none"}
          doctorName={data.preferences?.userName}
        />

        {/* Previous Active Shift Warning Banner (Forgot to End Shift) */}
        {previousActiveShift && !isPreviousBannerDismissed && (
          <PreviousShiftBanner
            shift={previousActiveShift}
            onEndPreviousShift={() => handleEndShift(previousActiveShift.id)}
            onDismiss={() => setIsPreviousBannerDismissed(true)}
          />
        )}

        {/* Responsive Workspace Grid: Stacked on Mobile, Side-by-Side on Desktop */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left / Primary Column: Today's Shift Card Workspace */}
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
            ) : !todayShift ? (
              <EmptyState onStartShift={handleStartShift} />
            ) : (
              <CurrentShift
                shift={todayShift}
                onStartShift={handleStartShift}
                onEndShift={() => handleEndShift(todayShift.id)}
                onCheckIn={handleStartShift}
                onCheckOut={() => handleEndShift(todayShift.id)}
                onOpenMoodSheet={() => setIsMoodSheetOpen(true)}
              />
            )}
          </div>

          {/* Right Column: Upcoming Scheduled Shifts */}
          <div className="lg:col-span-5 space-y-6">
            <UpcomingShiftsSection shifts={data.shifts} hasTodayShift={Boolean(todayShift)} />
          </div>
        </div>

        {/* Developer Tools Panel (Development Mode Only) */}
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

        {/* Schedule Shift Dialog Modal */}
        <ScheduleShiftDialog
          isOpen={isScheduleDialogOpen}
          onClose={() => setIsScheduleDialogOpen(false)}
          onSchedule={handleScheduleShiftSubmit}
          existingShifts={data.shifts}
          defaultHospital={data.preferences?.preferredHospital}
          defaultDepartment={data.preferences?.departments?.find((d) => d.isPrimary)?.name || data.preferences?.departments?.[0]?.name}
          departments={data.preferences?.departments || []}
        />

        {/* Mood Bottom Sheet */}
        <MoodSheet
          isOpen={isMoodSheetOpen}
          onClose={() => setIsMoodSheetOpen(false)}
          initialMood={todayShift?.mood || previousActiveShift?.mood}
          initialNotes={todayShift?.notes || previousActiveShift?.notes}
          onSave={handleSaveMoodAndNotes}
        />
      </div>
    </AppShell>
  );
}
