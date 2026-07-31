"use client";

import { useState, useMemo } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useWorkJournalStore } from "@/lib/store";
import type { PersonalShift } from "@/lib/store/types";
import { ShiftDetailSheet } from "@/features/calendar/components/shift-detail-sheet";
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
  calculateSummaryMetrics,
  calculateWeeklyChartData,
  calculateMonthlyStats,
  calculateMonthDepartmentHoursMap,
  filterShifts,
  type TimeRange,
} from "@/features/activity/utils/activity-utils";

export default function ActivityPage() {
  const { data } = useWorkJournalStore();
  const [timeRange, setTimeRange] = useState<TimeRange>("month");
  const [targetMonthDate, setTargetMonthDate] = useState<Date>(new Date());
  const [selectedDayIso, setSelectedDayIso] = useState<string | undefined>(undefined);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [typeFilter, setTypeFilter] = useState<string>("all");

  const [selectedShift, setSelectedShift] = useState<PersonalShift | undefined>(undefined);
  const [isDetailSheetOpen, setIsDetailSheetOpen] = useState<boolean>(false);

  const completedShifts = useMemo(() => {
    return data.shifts.filter((s) => s.status === "completed" || s.status === "active");
  }, [data.shifts]);

  const summary = useMemo(() => {
    return calculateSummaryMetrics(data.shifts, targetMonthDate);
  }, [data.shifts, targetMonthDate]);

  const weeklyChartDays = useMemo(() => {
    return calculateWeeklyChartData(data.shifts, targetMonthDate, selectedDayIso);
  }, [data.shifts, targetMonthDate, selectedDayIso]);

  const monthlyStats = useMemo(() => {
    return calculateMonthlyStats(data.shifts, targetMonthDate);
  }, [data.shifts, targetMonthDate]);

  const departmentStats = useMemo(() => {
    return calculateMonthDepartmentHoursMap(data.shifts, targetMonthDate);
  }, [data.shifts, targetMonthDate]);

  const filteredHistory = useMemo(() => {
    return filterShifts(data.shifts, targetMonthDate, searchTerm, typeFilter, selectedDayIso);
  }, [data.shifts, targetMonthDate, searchTerm, typeFilter, selectedDayIso]);

  const handleSelectShift = (shift: PersonalShift) => {
    setSelectedShift(shift);
    setIsDetailSheetOpen(true);
  };

  return (
    <AppShell>
      <div className="max-w-md md:max-w-4xl lg:max-w-7xl mx-auto space-y-6 pb-24 pt-2 transition-all">
        {/* Header with Time Range Switcher */}
        <ActivityHeader
          timeRange={timeRange}
          onTimeRangeChange={setTimeRange}
        />

        {completedShifts.length === 0 ? (
          /* Empty State when no completed shifts exist */
          <EmptyActivityState />
        ) : (
          <>
            {/* Quick Summary Cards (Hours First Typography) */}
            <SummaryCards
              today={summary.today}
              week={summary.week}
              month={summary.month}
              totalCompleted={summary.totalCompleted}
            />

            {/* Weekly Hours Chart (Respects Selected Week & Zero Days 0h) */}
            <WeeklyHoursChart
              days={weeklyChartDays}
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
            <DepartmentHoursCard departmentStats={departmentStats} />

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

        {/* Reused Shift Detail Sheet */}
        <ShiftDetailSheet
          isOpen={isDetailSheetOpen}
          onClose={() => setIsDetailSheetOpen(false)}
          dateString={selectedShift?.date || new Date().toISOString().split("T")[0]}
          shift={selectedShift}
          doctorName={data.preferences?.userName}
          onScheduleForDate={() => {}}
        />
      </div>
    </AppShell>
  );
}
