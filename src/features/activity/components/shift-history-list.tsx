"use client";

import { useState, useMemo } from "react";
import type { PersonalShift } from "@/lib/store/types";
import { ShiftHistoryCard } from "./shift-history-card";
import { Button } from "@/components/ui/button";
import { History, ChevronLeft, ChevronRight, ListFilter } from "lucide-react";
import { sortShiftsByDateAndPriority } from "@/features/shifts/utils/shift-ordering";

export interface ShiftHistoryListProps {
  shifts: PersonalShift[];
  onSelectShift: (shift: PersonalShift) => void;
}

export function ShiftHistoryList({ shifts, onSelectShift }: ShiftHistoryListProps) {
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(5);

  // Sort newest date first, and within each date: Ongoing -> Upcoming -> Completed
  // Must be called unconditionally (before any early return) to satisfy rules-of-hooks
  const sortedShifts = useMemo(() => sortShiftsByDateAndPriority(shifts), [shifts]);
  const totalItems = sortedShifts.length;
  const totalPages = Math.ceil(totalItems / pageSize);

  const safePage = Math.min(Math.max(1, currentPage), Math.max(1, totalPages));
  const startIndex = (safePage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalItems);
  const paginatedShifts = sortedShifts.slice(startIndex, endIndex);

  if (shifts.length === 0) {
    return (
      <div className="p-8 text-center space-y-2 bg-card rounded-3xl border border-border/60 shadow-2xs">
        <History className="h-8 w-8 text-muted-foreground/50 mx-auto" />
        <h4 className="text-sm font-bold text-foreground">No Shifts Found</h4>
        <p className="text-xs text-muted-foreground font-medium max-w-xs mx-auto">
          No completed or active shifts match the selected time range, search term, or filters.
        </p>
      </div>
    );
  }

  const handlePageChange = (newPage: number) => {
    setCurrentPage(newPage);
  };

  const handlePageSizeChange = (newSize: number) => {
    setPageSize(newSize);
    setCurrentPage(1);
  };

  return (
    <div className="p-5 rounded-3xl bg-card border border-border/60 shadow-2xs space-y-4">
      {/* Header: Title, Total Badge & Page Size Selector */}
      <div className="flex items-center justify-between border-b border-border/40 pb-3 flex-wrap gap-2">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-primary" />
          <h3 className="text-xs font-bold text-foreground">Shift History</h3>
          <span className="text-[10px] font-extrabold uppercase px-2.5 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20">
            {totalItems} {totalItems === 1 ? "Shift" : "Shifts"}
          </span>
        </div>

        {/* Page Size Selector */}
        <div className="flex items-center gap-1.5 text-xs">
          <span className="text-muted-foreground text-[11px] font-medium flex items-center gap-1">
            <ListFilter className="h-3 w-3" /> Show:
          </span>
          {[5, 10, 20].map((size) => (
            <button
              key={size}
              type="button"
              onClick={() => handlePageSizeChange(size)}
              className={`px-2 py-0.5 rounded-lg text-[11px] font-mono font-bold transition-all cursor-pointer ${
                pageSize === size
                  ? "bg-primary text-primary-foreground shadow-xs"
                  : "bg-muted/50 text-muted-foreground hover:text-foreground hover:bg-muted"
              }`}
            >
              {size}
            </button>
          ))}
        </div>
      </div>

      {/* Internal Scrollable Shift List */}
      <div className="max-h-[480px] sm:max-h-[540px] overflow-y-auto pr-1 space-y-3 custom-scrollbar">
        {paginatedShifts.map((shift) => (
          <ShiftHistoryCard
            key={shift.id}
            shift={shift}
            onClick={onSelectShift}
          />
        ))}
      </div>

      {/* Pagination Footer Controls */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between pt-3 border-t border-border/40 text-xs flex-wrap gap-2">
          <span className="text-[11px] text-muted-foreground font-mono font-medium">
            Showing <strong className="text-foreground">{startIndex + 1}–{endIndex}</strong> of <strong className="text-foreground">{totalItems}</strong> shifts
          </span>

          <div className="flex items-center gap-1.5">
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage <= 1}
              onClick={() => handlePageChange(safePage - 1)}
              className="h-8 px-2.5 rounded-xl text-xs font-bold border-border/60 disabled:opacity-30 cursor-pointer"
            >
              <ChevronLeft className="h-3.5 w-3.5 mr-0.5" />
              <span>Prev</span>
            </Button>

            <span className="text-[11px] font-mono font-bold px-2 py-1 rounded-lg bg-muted/40 text-foreground">
              {safePage} / {totalPages}
            </span>

            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={safePage >= totalPages}
              onClick={() => handlePageChange(safePage + 1)}
              className="h-8 px-2.5 rounded-xl text-xs font-bold border-border/60 disabled:opacity-30 cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="h-3.5 w-3.5 ml-0.5" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
