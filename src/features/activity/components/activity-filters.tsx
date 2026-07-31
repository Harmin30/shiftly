"use client";

import { Search } from "lucide-react";
import { Input } from "@/components/ui/input";

export interface ActivityFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  typeFilter: string;
  onTypeFilterChange: (value: string) => void;
}

const SHIFT_TYPE_FILTERS = [
  { value: "all", label: "All" },
  { value: "morning", label: "Morning" },
  { value: "evening", label: "Evening" },
  { value: "night", label: "Night" },
  { value: "on_call", label: "On Call" },
  { value: "opd", label: "OPD" },
];

export function ActivityFilters({
  searchTerm,
  onSearchChange,
  typeFilter,
  onTypeFilterChange,
}: ActivityFiltersProps) {
  return (
    <div className="sticky top-14 z-10 bg-background/95 backdrop-blur-xs py-2 space-y-2.5 transition-all">
      {/* Search Input Box */}
      <div className="relative">
        <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Search hospital, department, shift type, notes..."
          className="pl-10 min-h-[44px] rounded-2xl text-sm bg-card border-border/60 shadow-2xs"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => onSearchChange("")}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-muted-foreground hover:text-foreground cursor-pointer"
          >
            Clear
          </button>
        )}
      </div>

      {/* Segmented Filter Chips */}
      <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none pb-0.5">
        {SHIFT_TYPE_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            onClick={() => onTypeFilterChange(f.value)}
            className={`px-3 py-1.5 rounded-xl border text-xs font-semibold shrink-0 transition-all cursor-pointer ${
              typeFilter === f.value
                ? "border-primary bg-primary text-primary-foreground shadow-xs"
                : "border-border/60 bg-card text-muted-foreground hover:bg-accent"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>
    </div>
  );
}
