"use client";

import { useState } from "react";
import type { PersonalShift } from "@/lib/store/types";
import { ShiftHistoryCard } from "./shift-history-card";
import { Button } from "@/components/ui/button";

export interface ShiftHistoryListProps {
  shifts: PersonalShift[];
  onSelectShift: (shift: PersonalShift) => void;
}

const ITEMS_PER_PAGE = 20;

export function ShiftHistoryList({ shifts, onSelectShift }: ShiftHistoryListProps) {
  const [displayCount, setDisplayCount] = useState<number>(ITEMS_PER_PAGE);

  if (shifts.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-muted-foreground font-medium bg-card rounded-3xl border border-border/60">
        No shifts matching the selected month, search or filter.
      </div>
    );
  }

  // Sort newest first
  const sortedShifts = [...shifts].sort((a, b) => b.date.localeCompare(a.date));
  const visibleShifts = sortedShifts.slice(0, displayCount);
  const hasMore = displayCount < sortedShifts.length;

  return (
    <div className="space-y-3 pt-1">
      {/* Clean Timeline Stack (No redundant month headers!) */}
      <div className="space-y-2.5">
        {visibleShifts.map((shift) => (
          <ShiftHistoryCard
            key={shift.id}
            shift={shift}
            onClick={onSelectShift}
          />
        ))}
      </div>

      {/* Pagination Load More CTA */}
      {hasMore && (
        <div className="pt-3 text-center">
          <Button
            type="button"
            variant="outline"
            onClick={() => setDisplayCount((prev) => prev + ITEMS_PER_PAGE)}
            className="h-10 px-6 rounded-2xl text-xs font-bold border-border cursor-pointer"
          >
            Load More Shifts ({sortedShifts.length - displayCount} remaining)
          </Button>
        </div>
      )}
    </div>
  );
}
