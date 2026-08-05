"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { AppShell } from "@/components/layout/app-shell";
import { useWorkJournalStore } from "@/lib/store";
import { useMounted } from "@/hooks/use-mounted";
import { sortShiftsByDateAndPriority } from "@/features/shifts/utils/shift-ordering";
import {
  MyShiftsGroupedList,
  MyShiftsFilterSheet,
} from "@/features/activity/components";
import {
  ArrowLeft,
  Search,
  X,
  SlidersHorizontal,
  Check,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export default function MyShiftsPage() {
  const mounted = useMounted();
  const { data, isHydrated } = useWorkJournalStore();

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [selectedHospital, setSelectedHospital] = useState("all");
  const [selectedDepartment, setSelectedDepartment] = useState("all");
  const [selectedTimeRange, setSelectedTimeRange] = useState("all");
  const [isFilterSheetOpen, setIsFilterSheetOpen] = useState(false);

  // Extract unique hospital names & department names for filters
  const { hospitals, departments } = useMemo(() => {
    const hSet = new Set<string>();
    const dSet = new Set<string>();
    data.shifts.forEach((s) => {
      if (s.hospital) hSet.add(s.hospital);
      if (s.department) dSet.add(s.department);
    });
    return {
      hospitals: Array.from(hSet).sort(),
      departments: Array.from(dSet).sort(),
    };
  }, [data.shifts]);

  // Active advanced filters count
  const activeAdvancedFilterCount = useMemo(() => {
    let count = 0;
    if (selectedHospital !== "all") count++;
    if (selectedDepartment !== "all") count++;
    if (selectedTimeRange !== "all") count++;
    return count;
  }, [selectedHospital, selectedDepartment, selectedTimeRange]);

  // Master Filter & Sort Logic
  const filteredShifts = useMemo(() => {
    let list = [...data.shifts];

    // Status filter
    if (statusFilter !== "all") {
      list = list.filter((s) => {
        if (statusFilter === "completed") return s.status === "completed";
        if (statusFilter === "active") return s.status === "active" || s.status === "on_break";
        if (statusFilter === "upcoming") return s.status === "upcoming";
        if (statusFilter === "missed") return s.status === "missed";
        return true;
      });
    }

    // Hospital filter
    if (selectedHospital !== "all") {
      list = list.filter((s) => s.hospital === selectedHospital);
    }

    // Department filter
    if (selectedDepartment !== "all") {
      list = list.filter((s) => s.department === selectedDepartment);
    }

    // Search term filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      list = list.filter((s) => {
        const matchTitle = s.shiftName?.toLowerCase().includes(q);
        const matchHospital = s.hospital?.toLowerCase().includes(q);
        const matchDept = s.department?.toLowerCase().includes(q);
        const matchNotes = s.notes?.toLowerCase().includes(q);
        const matchType = s.shiftType?.toLowerCase().includes(q);
        return matchTitle || matchHospital || matchDept || matchNotes || matchType;
      });
    }

    // Sort newest date first, and within each date: Ongoing -> Upcoming -> Completed
    return sortShiftsByDateAndPriority(list);
  }, [
    data.shifts,
    statusFilter,
    selectedHospital,
    selectedDepartment,
    searchQuery,
  ]);

  const handleResetAllFilters = () => {
    setSearchQuery("");
    setStatusFilter("all");
    setSelectedHospital("all");
    setSelectedDepartment("all");
    setSelectedTimeRange("all");
  };

  const isReady = mounted && isHydrated;

  return (
    <AppShell>
      <div className="max-w-md md:max-w-3xl lg:max-w-5xl mx-auto space-y-6 pb-24 pt-2">
        {/* Sleek Header & Breadcrumb */}
        <div className="space-y-2.5">
          <Link
            href="/activity"
            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-muted/40 text-xs font-bold text-muted-foreground hover:text-foreground hover:bg-muted transition-all cursor-pointer border border-border/30"
          >
            <ArrowLeft className="h-3.5 w-3.5 text-primary" />
            <span>Dashboard</span>
          </Link>

          <div className="flex items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="flex items-center gap-3">
                <h1 className="text-2xl sm:text-3xl font-black tracking-tight text-foreground">
                  My Shifts
                </h1>
                <span className="text-xs font-mono font-extrabold px-3 py-1 rounded-full bg-primary/10 text-primary border border-primary/20 shrink-0">
                  {filteredShifts.length} {filteredShifts.length === 1 ? "Shift" : "Shifts"}
                </span>
              </div>
              <p className="text-xs text-muted-foreground font-medium max-w-md">
                Browse your completed shifts, worked hours and departments.
              </p>
            </div>
          </div>
        </div>

        {/* Search Bar & Status Chips Bar */}
        <div className="space-y-3">
          {/* Glassmorphic Search Input */}
          <div className="relative flex items-center">
            <Search className="absolute left-3.5 h-4 w-4 text-muted-foreground pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search hospital, department or shift..."
              className="w-full h-11 pl-10 pr-10 rounded-2xl bg-card border border-border/70 text-sm font-medium text-foreground placeholder:text-muted-foreground/60 focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary transition-all shadow-2xs"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery("")}
                className="absolute right-3.5 p-1 rounded-lg text-muted-foreground hover:text-foreground transition-colors"
                aria-label="Clear search"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {/* Status Filter Chips & Advanced Filter Button */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none max-w-full">
              {[
                { id: "all", label: "All" },
                { id: "completed", label: "Completed" },
                { id: "active", label: "On Going" },
                { id: "upcoming", label: "Upcoming" },
                { id: "missed", label: "Missed" },
              ].map((chip) => {
                const isSelected = statusFilter === chip.id;
                return (
                  <button
                    key={chip.id}
                    type="button"
                    onClick={() => setStatusFilter(chip.id)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1 border ${
                      isSelected
                        ? "bg-primary/15 text-primary border-primary/40 font-extrabold shadow-2xs"
                        : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 border-border/30"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 shrink-0" />}
                    <span>{chip.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Advanced Filters Button */}
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => setIsFilterSheetOpen(true)}
              className="h-8.5 rounded-2xl font-extrabold text-xs gap-1.5 cursor-pointer border-border/60 shrink-0 hover:bg-accent"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 text-primary" />
              <span>Filters</span>
              {activeAdvancedFilterCount > 0 && (
                <span className="h-4.5 w-4.5 rounded-full bg-primary text-primary-foreground text-[10px] font-mono font-black flex items-center justify-center">
                  {activeAdvancedFilterCount}
                </span>
              )}
            </Button>
          </div>
        </div>

        {/* Date Grouped Master List */}
        {!isReady ? (
          <div className="space-y-4 pt-2">
            <div className="h-5 w-32 rounded-md bg-muted/60 animate-pulse" />
            <div className="space-y-3">
              <div className="h-24 w-full rounded-3xl bg-muted/40 animate-pulse" />
              <div className="h-24 w-full rounded-3xl bg-muted/40 animate-pulse" />
            </div>
          </div>
        ) : (
          <MyShiftsGroupedList
            shifts={filteredShifts}
            searchQuery={searchQuery}
            statusFilter={statusFilter}
            onResetSearchOrFilters={handleResetAllFilters}
          />
        )}
      </div>

      {/* Advanced Filter Sheet with Live Result Counter */}
      <MyShiftsFilterSheet
        isOpen={isFilterSheetOpen}
        onClose={() => setIsFilterSheetOpen(false)}
        hospitals={hospitals}
        departments={departments}
        selectedHospital={selectedHospital}
        setSelectedHospital={setSelectedHospital}
        selectedDepartment={selectedDepartment}
        setSelectedDepartment={setSelectedDepartment}
        selectedTimeRange={selectedTimeRange}
        setSelectedTimeRange={setSelectedTimeRange}
        onResetFilters={handleResetAllFilters}
        matchCount={filteredShifts.length}
      />
    </AppShell>
  );
}
