"use client";

import { useState, useMemo } from "react";
import type { PersonalShift } from "@/lib/store/types";
import { MyShiftsSummaryCard } from "./my-shifts-summary-card";
import { Skeleton } from "@/components/feedback/skeleton";
import { History, Search, CalendarX, Sparkles, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatDeterministicDateIso } from "@/lib/utils";

export interface MyShiftsGroupedListProps {
  shifts: PersonalShift[];
  searchQuery: string;
  statusFilter: string;
  onSelectShift?: (shift: PersonalShift) => void;
  onResetSearchOrFilters?: () => void;
}

const BATCH_SIZE = 8; // Number of items per batch for progressive loading

function formatSmartGroupHeader(dateIso: string): string {
  const today = new Date();
  const todayIso = formatDeterministicDateIso(today);

  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const yesterdayIso = formatDeterministicDateIso(yesterday);

  if (dateIso === todayIso) return "Today";
  if (dateIso === yesterdayIso) return "Yesterday";

  const dateObj = new Date(dateIso + "T00:00:00");
  if (isNaN(dateObj.getTime())) return dateIso;

  return new Intl.DateTimeFormat("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(dateObj);
}

export function MyShiftsGroupedList({
  shifts,
  searchQuery,
  statusFilter,
  onSelectShift,
  onResetSearchOrFilters,
}: MyShiftsGroupedListProps) {
  const [visibleCount, setVisibleCount] = useState<number>(BATCH_SIZE);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);

  // Reset pagination batch when filters or search change
  // Uses React's recommended "adjusting state during render" pattern with previous state tracking
  const currentFilterKey = `${searchQuery}|${statusFilter}|${shifts.length}`;
  const [prevFilterKey, setPrevFilterKey] = useState(currentFilterKey);
  if (currentFilterKey !== prevFilterKey) {
    setPrevFilterKey(currentFilterKey);
    setVisibleCount(BATCH_SIZE);
  }

  // Group shifts by date ISO string
  const groupedShifts = useMemo(() => {
    const visibleBatch = shifts.slice(0, visibleCount);
    const groups: { dateIso: string; label: string; items: PersonalShift[] }[] = [];
    const groupMap = new Map<string, PersonalShift[]>();

    visibleBatch.forEach((s) => {
      const key = s.date || "unknown";
      if (!groupMap.has(key)) {
        groupMap.set(key, []);
      }
      groupMap.get(key)!.push(s);
    });

    groupMap.forEach((items, dateIso) => {
      groups.push({
        dateIso,
        label: formatSmartGroupHeader(dateIso),
        items,
      });
    });

    return groups;
  }, [shifts, visibleCount]);

  const totalItems = shifts.length;
  const hasMore = visibleCount < totalItems;

  const handleLoadMore = () => {
    setIsLoadingMore(true);
    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, totalItems));
      setIsLoadingMore(false);
    }, 200);
  };

  // ── Polished Contextual Empty States ──
  if (totalItems === 0) {
    if (searchQuery.trim()) {
      return (
        <div className="p-8 text-center space-y-4 bg-card rounded-3xl border border-border/60 shadow-2xs animate-in fade-in-0">
          <div className="h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground mx-auto">
            <Search className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-foreground">No Shifts Matched</h4>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              No shifts found matching &quot;<strong className="text-foreground">{searchQuery}</strong>&quot;.
            </p>
          </div>
          {onResetSearchOrFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetSearchOrFilters}
              className="h-8 rounded-xl font-bold text-xs cursor-pointer border-border/60"
            >
              Clear Search
            </Button>
          )}
        </div>
      );
    }

    if (statusFilter !== "all") {
      return (
        <div className="p-8 text-center space-y-4 bg-card rounded-3xl border border-border/60 shadow-2xs animate-in fade-in-0">
          <div className="h-12 w-12 rounded-2xl bg-muted/60 flex items-center justify-center text-muted-foreground mx-auto">
            <CalendarX className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <h4 className="text-base font-bold text-foreground">No {statusFilter} Shifts</h4>
            <p className="text-xs text-muted-foreground max-w-xs mx-auto">
              No shifts match the active status filter.
            </p>
          </div>
          {onResetSearchOrFilters && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={onResetSearchOrFilters}
              className="h-8 rounded-xl font-bold text-xs cursor-pointer border-border/60"
            >
              View All Statuses
            </Button>
          )}
        </div>
      );
    }

    return (
      <div className="p-8 text-center space-y-4 bg-card rounded-3xl border border-border/60 shadow-2xs animate-in fade-in-0">
        <div className="h-12 w-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary mx-auto">
          <History className="h-6 w-6" />
        </div>
        <div className="space-y-1">
          <h4 className="text-base font-bold text-foreground">No Shifts Available</h4>
          <p className="text-xs text-muted-foreground max-w-xs mx-auto">
            Your shift records will appear here as soon as you schedule or complete a shift.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Date Grouped List */}
      {groupedShifts.map((group) => (
        <div key={group.dateIso} className="space-y-3">
          {/* Smart Relative Date Header */}
          <div className="flex items-center gap-2 sticky top-14 z-10 py-1 bg-background/90 backdrop-blur-xs">
            <span className="text-xs font-black uppercase tracking-wider text-primary font-mono">
              {group.label}
            </span>
            <div className="h-px bg-border/40 flex-1" />
            <span className="text-[10px] font-mono text-muted-foreground font-semibold">
              {group.items.length} {group.items.length === 1 ? "shift" : "shifts"}
            </span>
          </div>

          {/* Group Items */}
          <div className="space-y-3">
            {group.items.map((s) => (
              <MyShiftsSummaryCard
                key={s.id}
                shift={s}
                searchQuery={searchQuery}
                onClick={onSelectShift}
              />
            ))}
          </div>
        </div>
      ))}

      {/* Progressive Loading Footer / Load More */}
      {hasMore && (
        <div className="pt-2 text-center">
          <Button
            type="button"
            variant="outline"
            disabled={isLoadingMore}
            onClick={handleLoadMore}
            className="w-full sm:w-auto h-9 px-6 rounded-2xl font-bold text-xs gap-1.5 cursor-pointer border-border/60 hover:bg-accent"
          >
            {isLoadingMore ? (
              <div className="flex items-center gap-2">
                <Skeleton className="h-3 w-3 rounded-full animate-spin" />
                <span>Loading more shifts...</span>
              </div>
            ) : (
              <>
                <span>Load More Shifts</span>
                <ChevronDown className="h-4 w-4 text-primary" />
              </>
            )}
          </Button>
        </div>
      )}

      {/* Subtle "End of History" Footer State */}
      {!hasMore && totalItems > 0 && (
        <div className="pt-4 pb-2 text-center space-y-1">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-muted/30 border border-border/30 text-[11px] font-mono text-muted-foreground">
            <Sparkles className="h-3 w-3 text-primary" />
            <span>End of Shifts ({totalItems} total)</span>
          </div>
        </div>
      )}
    </div>
  );
}
