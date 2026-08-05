"use client";

import { BottomSheet } from "@/components/ui/bottom-sheet";
import { Button } from "@/components/ui/button";
import { SlidersHorizontal, RotateCcw, Building2, Stethoscope, Calendar, Check } from "lucide-react";

export interface MyShiftsFilterSheetProps {
  isOpen: boolean;
  onClose: () => void;
  hospitals: string[];
  departments: string[];
  selectedHospital: string;
  setSelectedHospital: (hospital: string) => void;
  selectedDepartment: string;
  setSelectedDepartment: (department: string) => void;
  selectedTimeRange: string;
  setSelectedTimeRange: (range: string) => void;
  onResetFilters: () => void;
  matchCount?: number;
}

export function MyShiftsFilterSheet({
  isOpen,
  onClose,
  hospitals,
  departments,
  selectedHospital,
  setSelectedHospital,
  selectedDepartment,
  setSelectedDepartment,
  selectedTimeRange,
  setSelectedTimeRange,
  onResetFilters,
  matchCount,
}: MyShiftsFilterSheetProps) {
  const activeCount =
    (selectedHospital !== "all" ? 1 : 0) +
    (selectedDepartment !== "all" ? 1 : 0) +
    (selectedTimeRange !== "all" ? 1 : 0);

  const hasActiveFilters = activeCount > 0;

  return (
    <BottomSheet isOpen={isOpen} onClose={onClose} showCloseButton={true}>
      <div className="space-y-5 pb-6 pt-1">
        {/* Header Bar */}
        <div className="flex items-center justify-between border-b border-border/40 pb-3">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-xl bg-primary/10 flex items-center justify-center text-primary">
              <SlidersHorizontal className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base font-bold text-foreground">Filter Shifts</h3>
                {activeCount > 0 && (
                  <span className="text-[10px] font-mono font-extrabold px-2 py-0.5 rounded-full bg-primary/15 text-primary border border-primary/30">
                    {activeCount} active
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground font-medium">Filter by time range, hospital, or department.</p>
            </div>
          </div>

          {hasActiveFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onResetFilters}
              className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1 px-2.5 rounded-xl cursor-pointer hover:bg-muted/50"
            >
              <RotateCcw className="h-3 w-3 text-primary" />
              <span>Reset</span>
            </Button>
          )}
        </div>

        {/* 1. Time Range Filter */}
        <div className="space-y-2">
          <label className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5 text-muted-foreground">
            <Calendar className="h-3.5 w-3.5 text-primary shrink-0" />
            <span>Time Range</span>
          </label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              { id: "all", label: "All Time" },
              { id: "month", label: "This Month" },
              { id: "week", label: "This Week" },
              { id: "last30", label: "Last 30 Days" },
            ].map((range) => {
              const isSelected = selectedTimeRange === range.id;
              return (
                <button
                  key={range.id}
                  type="button"
                  onClick={() => setSelectedTimeRange(range.id)}
                  className={`py-2 px-3 rounded-2xl text-xs font-semibold transition-all cursor-pointer text-center flex items-center justify-center gap-1.5 border ${
                    isSelected
                      ? "bg-primary/15 text-primary border-primary/40 font-extrabold shadow-2xs"
                      : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 border-border/30"
                  }`}
                >
                  {isSelected && <Check className="h-3 w-3 shrink-0" />}
                  <span>{range.label}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 2. Hospital Filter */}
        {hospitals.length > 0 && (
          <div className="space-y-2">
            <label className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5 text-muted-foreground">
              <Building2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Hospital</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedHospital("all")}
                className={`px-3 py-1.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  selectedHospital === "all"
                    ? "bg-primary/15 text-primary border-primary/40 font-extrabold shadow-2xs"
                    : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 border-border/30"
                }`}
              >
                {selectedHospital === "all" && <Check className="h-3 w-3 shrink-0" />}
                <span>All Hospitals</span>
              </button>
              {hospitals.map((h) => {
                const isSelected = selectedHospital === h;
                return (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setSelectedHospital(h)}
                    className={`px-3 py-1.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${
                      isSelected
                        ? "bg-primary/15 text-primary border-primary/40 font-extrabold shadow-2xs"
                        : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 border-border/30"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 shrink-0" />}
                    <span>{h}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 3. Department Filter */}
        {departments.length > 0 && (
          <div className="space-y-2">
            <label className="text-xs font-extrabold text-foreground uppercase tracking-wider flex items-center gap-1.5 text-muted-foreground">
              <Stethoscope className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Department / Specialty</span>
            </label>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedDepartment("all")}
                className={`px-3 py-1.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${
                  selectedDepartment === "all"
                    ? "bg-primary/15 text-primary border-primary/40 font-extrabold shadow-2xs"
                    : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 border-border/30"
                }`}
              >
                {selectedDepartment === "all" && <Check className="h-3 w-3 shrink-0" />}
                <span>All Departments</span>
              </button>
              {departments.map((d) => {
                const isSelected = selectedDepartment === d;
                return (
                  <button
                    key={d}
                    type="button"
                    onClick={() => setSelectedDepartment(d)}
                    className={`px-3 py-1.5 rounded-2xl text-xs font-semibold transition-all cursor-pointer flex items-center gap-1.5 border ${
                      isSelected
                        ? "bg-primary/15 text-primary border-primary/40 font-extrabold shadow-2xs"
                        : "bg-muted/30 text-muted-foreground hover:text-foreground hover:bg-muted/60 border-border/30"
                    }`}
                  >
                    {isSelected && <Check className="h-3 w-3 shrink-0" />}
                    <span>{d}</span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Action Button */}
        <div className="pt-3 border-t border-border/40">
          <Button
            type="button"
            onClick={onClose}
            className="w-full h-11 rounded-2xl font-extrabold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm text-xs cursor-pointer gap-2 transition-all active:scale-[0.99]"
          >
            <span>
              {matchCount !== undefined
                ? `Apply Filters (${matchCount} ${matchCount === 1 ? "Shift" : "Shifts"})`
                : "Apply Filters"}
            </span>
          </Button>
        </div>
      </div>
    </BottomSheet>
  );
}
