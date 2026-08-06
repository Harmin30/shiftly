"use client";

import { useState, useEffect, useRef, useMemo } from "react";

import { AppShell } from "@/components/layout/app-shell";
import { useWorkJournalStore, parseShiftStartMs } from "@/lib/store";
import { useMounted } from "@/hooks/use-mounted";
import { formatDeterministicDateLabel, formatDeterministicDateIso } from "@/lib/utils";
import { StartupLogger } from "@/lib/utils/startup-logger";
import type { ShiftMood } from "@/lib/store/types";

import { isReminderDue } from "@/lib/services/shift-reminder-service";
import { useToast } from "@/components/ui/toast";
import dynamic from "next/dynamic";
import {
  HomeHeader,
  PreviousShiftBanner,
  EmptyState,
  CurrentShift,
  UpcomingShiftsSection,
  TodaysScheduleCard,
} from "@/features/home/components";

import type { ShiftFormData } from "@/features/shifts/validators/shift-validator";
import { Palmtree } from "lucide-react";
import { DashboardSkeleton } from "@/features/home/components/dashboard-skeleton";

const DepartmentTransferDialog = dynamic(
  () => import("@/features/home/components/department-transfer-dialog").then((m) => m.DepartmentTransferDialog),
  { ssr: false }
);
const StartShiftSheet = dynamic(
  () => import("@/features/home/components/start-shift-sheet").then((m) => m.StartShiftSheet),
  { ssr: false }
);
const MoodSheet = dynamic(
  () => import("@/features/home/components/mood-sheet").then((m) => m.MoodSheet),
  { ssr: false }
);
const ScheduleShiftDialog = dynamic(
  () => import("@/features/shifts/components/schedule-shift-dialog").then((m) => m.ScheduleShiftDialog),
  { ssr: false }
);
const DeveloperTools = dynamic(
  () => import("@/components/dev/developer-tools").then((m) => m.DeveloperTools),
  { ssr: false }
);


export default function HomePage() {
  const mounted = useMounted();
  const {
    data,
    isHydrated,
    startShift,
    endShift,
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

  // Mark First UI Rendered & Interactive milestones
  useEffect(() => {
    if (mounted && isHydrated) {
      StartupLogger.markFirstUiRendered();
      StartupLogger.markInteractive();
    }
  }, [mounted, isHydrated]);

  // Memoize shift selections to isolate from 1-second interval live tick
  const { todayIso, todayShifts, activeShift, previousActiveShift, nextShift, todayLeave } = useMemo(() => {
    const iso = formatDeterministicDateIso(new Date());
    const tShifts = data.shifts.filter((s) => s.date === iso);
    const aShift = data.shifts.find((s) => s.status === "active");
    const prevActive = data.shifts.find((s) => s.status === "active" && s.date !== iso);
    const nShift = data.shifts
      .filter((s) => s.status === "upcoming")
      .sort((a, b) => parseShiftStartMs(a) - parseShiftStartMs(b))[0];
    const tLeave = data.leaves.find(
      (l) => l.startDate === iso || l.endDate === iso || l.date === iso
    );
    return {
      todayIso: iso,
      todayShifts: tShifts,
      activeShift: aShift,
      previousActiveShift: prevActive,
      nextShift: nShift,
      todayLeave: tLeave,
    };
  }, [data.shifts, data.leaves]);

  const reminderFiredRef = useRef<Record<string, boolean>>({});

  // Single source of truth for mid-shift reminder evaluation & live timer tick (1 second interval)
  useEffect(() => {
    if (activeShift?.status !== "active") return;

    if (activeShift.lastReminderAt || activeShift.lastReminderResponse) {
      reminderFiredRef.current[activeShift.id] = true;
    }

    const checkAndTriggerReminder = () => {
      if (
        !reminderFiredRef.current[activeShift.id] &&
        isReminderDue(activeShift)
      ) {
        reminderFiredRef.current[activeShift.id] = true;
        setIsTransferDialogOpen(true);
      }
    };

    checkAndTriggerReminder();

    const interval = setInterval(() => {
      setTick((t) => t + 1);
      checkAndTriggerReminder();
    }, 1000);

    return () => clearInterval(interval);
  }, [activeShift]);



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
      toast(`✓ Department updated to ${newDept}`);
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

  const [isRevealingDashboard, setIsRevealingDashboard] = useState<boolean>(false);

  const handleSaveMoodAndNotes = (mood: ShiftMood, notes?: string) => {
    const targetId = endingShiftId || activeShift?.id || todayShifts[0]?.id || previousActiveShift?.id || data.activeShiftId;
    if (targetId) {
      endShift(targetId, mood, notes);
      toast("Shift completed");
      setEndingShiftId(undefined);
      setIsRevealingDashboard(true);
      setTimeout(() => {
        setIsRevealingDashboard(false);
      }, 300);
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

  const primaryShift = activeShift || todayShifts.find((s) => s.status === "upcoming") || todayShifts[0];
  const hasRemainingScheduledShiftToday = todayShifts.some((s) => s.status === "upcoming");

  // Cold Initial Load: Render DashboardSkeleton while store is hydrating to prevent EmptyState flicker
  if (!mounted || !isHydrated) {
    return (
      <AppShell>
        <DashboardSkeleton />
      </AppShell>
    );
  }

  return (
    <AppShell>
      <div
        suppressHydrationWarning
        className={`max-w-md md:max-w-3xl lg:max-w-6xl mx-auto space-y-6 pb-20 pt-2 transition-all duration-300 ease-out ${
          isRevealingDashboard ? "opacity-0 scale-95" : "opacity-100 scale-100"
        }`}
      >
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
                onStartAnotherShift={() => setIsStartShiftSheetOpen(true)}
                hasRemainingScheduledShiftToday={hasRemainingScheduledShiftToday}
              />
            )}

            {/* Today's Schedule Section (Multi-Shift Expandable List) */}
            <TodaysScheduleCard
              shifts={todayShifts}
              todayIso={todayIso}
              onAddShift={() => setIsScheduleDialogOpen(true)}
              onStartShift={handleStartShift}
              onEndShift={handleEndShift}
            />
          </div>

          {/* Secondary Column: Upcoming Shifts Section */}
          <div className="lg:col-span-5 space-y-6">
            <UpcomingShiftsSection shifts={data.shifts} hasTodayShift={todayShifts.length > 0} />
          </div>
        </div>

        {/* Developer Tools Panel */}
        <DeveloperTools />
      </div>

      {/* ── Overlay Dialogs ── rendered outside page layout container ── */}

      {/* Mid-Shift Transfer Reminder */}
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
    </AppShell>
  );
}

