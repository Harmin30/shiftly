"use client";

import { useState, useMemo } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useWorkJournalStore } from "@/lib/store";
import type { PersonalShift } from "@/lib/store/types";
import { ShiftDetailSheet } from "@/features/calendar/components/shift-detail-sheet";
import { ScheduleShiftDialog } from "@/features/shifts/components";
import { useToast } from "@/components/ui/toast";
import {
  ActivityHeader,
  OverviewInsightCards,
  PersonalInsightsCard,
  WeeklyHoursChart,
  MonthlyStatisticsCard,
  DepartmentHoursCard,
  ActivityFilters,
  ShiftHistoryList,
  EmptyActivityState,
  ActivityDrilldownSheets,
} from "@/features/activity/components";
import {
  buildAnalytics,
  buildMonthPeriod,
  buildWeekPeriod,
  buildCustomPeriod,
  filterShifts,
  type TimeRange,
  type MonthlyStats,
} from "@/features/activity/utils/activity-utils";
import { useMounted } from "@/hooks/use-mounted";

export default function ActivityPage() {
  const mounted = useMounted();
  const { data, isHydrated, updateShift, deleteShift } = useWorkJournalStore();
  const { toast } = useToast();
  const isClientReady = mounted && isHydrated;

  const [timeRange, setTimeRange] = useState<TimeRange>("month");
  const [targetMonthDate, setTargetMonthDate] = useState<Date>(new Date());
  
  // Custom date range state
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => {
    if (typeof window === "undefined") return "";
    return new Date().toISOString().split("T")[0];
  });

  // Drill-Down Sheet Modal States
  const [isShiftHistoryOpen, setIsShiftHistoryOpen] = useState<boolean>(false);
  const [isWorkHoursOpen, setIsWorkHoursOpen] = useState<boolean>(false);
  const [isDepartmentsOpen, setIsDepartmentsOpen] = useState<boolean>(false);
  const [isPerformanceOpen, setIsPerformanceOpen] = useState<boolean>(false);
  const [isMonthlyReportOpen, setIsMonthlyReportOpen] = useState<boolean>(false);

  const [selectedDayIso, setSelectedDayIso] = useState<string | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const [selectedShift, setSelectedShift] = useState<PersonalShift | undefined>(undefined);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState<boolean>(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState<boolean>(false);
  const [editingShift, setEditingShift] = useState<PersonalShift | undefined>(undefined);

  const selectedPeriod = useMemo(() => {
    if (timeRange === "week") {
      return buildWeekPeriod(targetMonthDate);
    }
    if (timeRange === "custom") {
      return buildCustomPeriod(customStartDate, customEndDate);
    }
    return buildMonthPeriod(targetMonthDate);
  }, [timeRange, targetMonthDate, customStartDate, customEndDate]);

  const analytics = useMemo(() => {
    return buildAnalytics({
      shifts: isClientReady ? data.shifts : [],
      period: selectedPeriod,
      selectedDayIso,
    });
  }, [data.shifts, selectedPeriod, isClientReady, selectedDayIso]);

  const monthlyStats = useMemo<MonthlyStats>(() => ({
    monthLabel: analytics.periodLabel,
    totalShifts: analytics.completedShifts,
    workingDays: analytics.workingDays,
    totalWorkedMinutes: analytics.totalWorkedMinutes,
    totalWorkedTime: analytics.totalWorkedTimeFormatted,
    overtimeHours: analytics.overtimeHours,
    avgShiftTime: analytics.avgShiftTimeFormatted,
    longestShiftTime: analytics.longestShiftTimeFormatted,
    longestShiftDate: analytics.longestShiftDate,
  }), [analytics]);

  const filteredHistory = useMemo(() => {
    return filterShifts(data.shifts, selectedPeriod, searchTerm, typeFilter, selectedDayIso);
  }, [data.shifts, selectedPeriod, searchTerm, typeFilter, selectedDayIso]);

  const handleSelectShift = (shift: PersonalShift) => {
    setSelectedShift(shift);
    setIsDetailSheetOpen(true);
  };

  const handleEditShift = (shift: PersonalShift) => {
    setEditingShift(shift);
    setIsDetailSheetOpen(false);
    setIsScheduleDialogOpen(true);
  };

  const handleDeleteShift = (shiftId: string) => {
    deleteShift(shiftId);
    toast("Shift deleted");
    setIsDetailSheetOpen(false);
  };

  const handleUpdateSubmit = (shiftId: string, updatedFields: Partial<PersonalShift>) => {
    updateShift(shiftId, updatedFields);
    toast("Shift updated");
    setIsScheduleDialogOpen(false);
  };

  const handleCustomDateChange = (startIso: string, endIso: string) => {
    setCustomStartDate(startIso);
    setCustomEndDate(endIso);
  };

  // Week Stepper Handlers for WeeklyHoursChart
  const handlePrevWeek = () => {
    const d = new Date(targetMonthDate);
    d.setDate(d.getDate() - 7);
    setTargetMonthDate(d);
  };

  const handleNextWeek = () => {
    const d = new Date(targetMonthDate);
    d.setDate(d.getDate() + 7);
    setTargetMonthDate(d);
  };

  const handleCurrentWeek = () => {
    setTargetMonthDate(new Date());
  };

  const now = new Date();
  const isCurrentWeek =
    targetMonthDate.getFullYear() === now.getFullYear() &&
    targetMonthDate.getMonth() === now.getMonth() &&
    Math.abs(targetMonthDate.getDate() - now.getDate()) < 7;

  return (
    <AppShell>
      <div className="max-w-md md:max-w-4xl lg:max-w-7xl mx-auto space-y-6 pb-24 pt-2 transition-all">
        {/* Section 1 — Hero Overview: Header with Week/Month/Custom Date Range Switcher */}
        <ActivityHeader
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          targetMonthDate={targetMonthDate}
          completedShifts={analytics.completedShifts}
          totalWorkedTime={analytics.totalWorkedTimeFormatted}
          customStartDate={customStartDate}
          customEndDate={customEndDate}
          onCustomDateChange={handleCustomDateChange}
          periodLabel={analytics.periodLabel}
        />

        {analytics.completedShifts === 0 ? (
          /* Section 9 — Empty State when no completed shifts exist in target period */
          <EmptyActivityState />
        ) : (
          <>
            {/* Section 2 — 4 Interactive Entry Point Insight Cards */}
            <OverviewInsightCards
              analytics={analytics}
              onOpenWorkHours={() => setIsWorkHoursOpen(true)}
              onOpenDepartments={() => setIsDepartmentsOpen(true)}
              onOpenPerformance={() => setIsPerformanceOpen(true)}
            />

            {/* Section 8 — Personal Insights: Deterministic Work History Insights */}
            <PersonalInsightsCard analytics={analytics} />

            {/* Section 3 — Weekly Hours Chart with Stepper Navigation */}
            <WeeklyHoursChart
              days={analytics.weeklyChartDays}
              selectedDayIso={selectedDayIso}
              onSelectDay={setSelectedDayIso}
              onPrevWeek={handlePrevWeek}
              onNextWeek={handleNextWeek}
              onCurrentWeek={handleCurrentWeek}
              weekDateRangeLabel={analytics.periodLabel}
              isCurrentWeek={isCurrentWeek}
            />

            {/* Section 4 — Selected Month / Period Summary Card with Popover Month Picker */}
            <MonthlyStatisticsCard
              stats={monthlyStats}
              targetMonthDate={targetMonthDate}
              onMonthDateChange={setTargetMonthDate}
              onOpenFullReport={() => setIsMonthlyReportOpen(true)}
            />

            {/* Section 5 — Department Insights: Breakdown Progress Indicators */}
            <DepartmentHoursCard departmentStats={analytics.departmentBreakdown} />

            {/* Search & Filter Bar */}
            <ActivityFilters
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
            />

            {/* Section 6 & 7 — Shift History List with Internal Scrollbar & Pagination */}
            <ShiftHistoryList
              shifts={filteredHistory}
              onSelectShift={handleSelectShift}
            />
          </>
        )}

        {/* Section 7 — Dedicated Interactive Drill-Down Sheets */}
        <ActivityDrilldownSheets
          analytics={analytics}
          monthlyStats={monthlyStats}
          shifts={filteredHistory}
          onSelectShift={handleSelectShift}
          isShiftHistoryOpen={isShiftHistoryOpen}
          onCloseShiftHistory={() => setIsShiftHistoryOpen(false)}
          isWorkHoursOpen={isWorkHoursOpen}
          onCloseWorkHours={() => setIsWorkHoursOpen(false)}
          isDepartmentsOpen={isDepartmentsOpen}
          onCloseDepartments={() => setIsDepartmentsOpen(false)}
          isPerformanceOpen={isPerformanceOpen}
          onClosePerformance={() => setIsPerformanceOpen(false)}
          isMonthlyReportOpen={isMonthlyReportOpen}
          onCloseMonthlyReport={() => setIsMonthlyReportOpen(false)}
        />

        {/* Reused Shift Detail Sheet */}
        <ShiftDetailSheet
          isOpen={isDetailSheetOpen}
          onClose={() => setIsDetailSheetOpen(false)}
          dateString={selectedShift?.date || new Date().toISOString().split("T")[0]}
          shift={selectedShift}
          doctorName={data.preferences?.userName}
          onScheduleForDate={() => {}}
          onEditShift={handleEditShift}
          onDeleteShift={handleDeleteShift}
        />

        {/* Edit Shift Dialog */}
        <ScheduleShiftDialog
          isOpen={isScheduleDialogOpen}
          onClose={() => setIsScheduleDialogOpen(false)}
          onSchedule={() => {}}
          onUpdate={handleUpdateSubmit}
          existingShifts={data.shifts}
          defaultHospital={data.preferences?.preferredHospital}
          defaultDepartment={data.preferences?.departments?.find((d) => d.isPrimary)?.name || data.preferences?.departments?.[0]?.name}
          departments={data.preferences?.departments || []}
          mode="edit"
          initialShift={editingShift}
        />
      </div>
    </AppShell>
  );
}
