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
  SummaryCards,
  WeeklyHoursChart,
  MonthlyStatisticsCard,
  DepartmentHoursCard,
  ActivityFilters,
  ShiftHistoryList,
  EmptyActivityState,
} from "@/features/activity/components";
import {
  buildAnalytics,
  buildMonthPeriod,
  filterShifts,
  type TimeRange,
  type MonthlyStats,
} from "@/features/activity/utils/activity-utils";

export default function ActivityPage() {
  const { data, updateShift, deleteShift } = useWorkJournalStore();
  const { toast } = useToast();

  const [timeRange, setTimeRange] = useState<TimeRange>("month");
  const [targetMonthDate, setTargetMonthDate] = useState<Date>(new Date());
  const [selectedDayIso, setSelectedDayIso] = useState<string | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const [selectedShift, setSelectedShift] = useState<PersonalShift | undefined>(undefined);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState<boolean>(false);
  const [isScheduleDialogOpen, setIsScheduleDialogOpen] = useState<boolean>(false);
  const [editingShift, setEditingShift] = useState<PersonalShift | undefined>(undefined);

  const monthPeriod = useMemo(() => buildMonthPeriod(targetMonthDate), [targetMonthDate]);

  const analytics = useMemo(() => {
    return buildAnalytics({
      shifts: data.shifts,
      period: monthPeriod,
      selectedDayIso,
    });
  }, [data.shifts, monthPeriod, selectedDayIso]);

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
    return filterShifts(data.shifts, targetMonthDate, searchTerm, typeFilter, selectedDayIso);
  }, [data.shifts, targetMonthDate, searchTerm, typeFilter, selectedDayIso]);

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

  return (
    <AppShell>
      <div className="max-w-md md:max-w-4xl lg:max-w-7xl mx-auto space-y-6 pb-24 pt-2 transition-all">
        {/* Header with Time Range Switcher and Month Context */}
        <ActivityHeader
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
          targetMonthDate={targetMonthDate}
        />

        {analytics.completedShifts === 0 ? (
          /* Empty State when no completed shifts exist */
          <EmptyActivityState />
        ) : (
          <>
            {/* Top Cards: Worked This Month, Completed Shifts, Working Days */}
            <SummaryCards
              workedThisMonth={analytics.totalWorkedTimeFormatted}
              completedShifts={analytics.completedShifts}
              workingDays={analytics.workingDays}
            />

            {/* Weekly Hours Chart (Respects Selected Week & Zero Days 0h) */}
            <WeeklyHoursChart
              days={analytics.weeklyChartDays}
              selectedDayIso={selectedDayIso}
              onSelectDay={setSelectedDayIso}
            />

            {/* Selected Month Summary Card with Inline Popover Month Picker */}
            <MonthlyStatisticsCard
              stats={monthlyStats}
              targetMonthDate={targetMonthDate}
              onMonthDateChange={setTargetMonthDate}
            />

            {/* Department Hours Breakdown */}
            <DepartmentHoursCard departmentStats={analytics.departmentBreakdown} />

            {/* Sticky Search & Segmented Filter Bar */}
            <ActivityFilters
              searchTerm={searchTerm}
              onSearchChange={setSearchTerm}
              typeFilter={typeFilter}
              onTypeFilterChange={setTypeFilter}
            />

            {/* Shift History Timeline List */}
            <ShiftHistoryList
              shifts={filteredHistory}
              onSelectShift={handleSelectShift}
            />
          </>
        )}

        {/* Single Source of Truth: Reused Shift Detail Sheet */}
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
