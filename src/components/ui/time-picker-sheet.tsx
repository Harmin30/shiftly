"use client";

import { useState, useRef, useEffect, useMemo } from "react";

import { Clock, Check, ChevronDown, Search, X } from "lucide-react";
import { Portal } from "./portal";
import { cn } from "@/lib/utils";

export interface TimePickerSheetProps {
  value: string; // e.g. "08:00 AM"
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}

/**
 * Programmatically generates 96 15-minute time options from 12:00 AM to 11:45 PM.
 * Memoized to prevent re-creation.
 */
const BASE_TIME_OPTIONS: string[] = (() => {
  const times: string[] = [];
  for (let h = 0; h < 24; h++) {
    for (let m = 0; m < 60; m += 15) {
      const period = h >= 12 ? "PM" : "AM";
      let displayHour = h % 12;
      if (displayHour === 0) displayHour = 12;
      const hourStr = String(displayHour).padStart(2, "0");
      const minStr = String(m).padStart(2, "0");
      times.push(`${hourStr}:${minStr} ${period}`);
    }
  }
  return times;
})();

export function TimePickerSheet({ value, onChange, label, className }: TimePickerSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  // Ensure current custom value is included in list if not standard 15-min interval
  const options = useMemo(() => {
    if (!value || BASE_TIME_OPTIONS.includes(value)) {
      return BASE_TIME_OPTIONS;
    }
    return [value, ...BASE_TIME_OPTIONS];
  }, [value]);

  // Filter options based on optional search query
  const filteredOptions = useMemo(() => {
    if (!searchQuery.trim()) return options;
    const query = searchQuery.trim().toLowerCase();
    return options.filter((t) => t.toLowerCase().includes(query));
  }, [options, searchQuery]);

  // Sync searchQuery reset when reopened
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setSearchQuery("");
    }
  }

  // Auto-scroll selected item to center of list when sheet opens
  useEffect(() => {
    if (isOpen) {
      const timer = setTimeout(() => {

        if (listRef.current) {
          const selectedEl = listRef.current.querySelector('[data-selected="true"]');
          if (selectedEl) {
            selectedEl.scrollIntoView({ block: "center", behavior: "smooth" });
          }
        }
      }, 50);
      return () => clearTimeout(timer);
    }
  }, [isOpen]);

  // Keyboard Escape listener
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen]);

  const handleSelectTime = (selectedTime: string) => {
    onChange(selectedTime);
    setIsOpen(false);
  };

  return (
    <div className={cn("relative", className)}>
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(true)}
        className="w-full flex items-center justify-between min-h-[44px] px-3.5 py-2 rounded-xl border border-input bg-card hover:bg-accent/50 text-foreground transition-all cursor-pointer shadow-2xs font-mono font-bold text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        aria-haspopup="dialog"
        aria-expanded={isOpen}
      >
        <span className="flex items-center gap-2 truncate">
          <Clock className="h-4 w-4 text-primary shrink-0" />
          <span>{value || "08:00 AM"}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0 transition-transform duration-200" />
      </button>

      {/* Time Picker Sheet Modal Popover */}
      {isOpen && (
        <Portal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label ? `Select ${label}` : "Select Time"}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in-0 duration-200"
          >
            {/* Backdrop Click Handler */}
            <div
              className="absolute inset-0"
              onClick={() => setIsOpen(false)}
              aria-hidden="true"
            />

            {/* Modal Sheet Container */}
            <div className="relative z-10 w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border shadow-2xl flex flex-col max-h-[85vh] overflow-hidden animate-in slide-in-from-bottom-5 sm:zoom-in-95 duration-200 text-card-foreground">
              {/* Header */}
              <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-border/40 shrink-0">
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-primary shrink-0" />
                  <h3 className="text-sm font-bold text-foreground">
                    {label ? `Select ${label}` : "Select Time"}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* Quick Search Filter */}
              <div className="p-3 border-b border-border/30 bg-muted/20 shrink-0">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search time (e.g. 08:00, 04:30 PM)..."
                    className="w-full h-9 pl-9 pr-3 text-xs bg-background border border-input rounded-xl text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                    autoFocus
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery("")}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-0.5"
                    >
                      <X className="h-3 w-3" />
                    </button>
                  )}
                </div>
              </div>

              {/* Scrollable Time Options List */}
              <div
                ref={listRef}
                className="flex-1 overflow-y-auto p-2 divide-y divide-border/20 space-y-1 text-sm scrollbar-thin touch-pan-y overscroll-contain"
                role="listbox"
              >
                {filteredOptions.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">
                    No matching times found
                  </div>
                ) : (
                  filteredOptions.map((timeOption) => {
                    const isSelected = timeOption === value;
                    return (
                      <button
                        key={timeOption}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        data-selected={isSelected}
                        onClick={() => handleSelectTime(timeOption)}
                        className={cn(
                          "w-full min-h-[48px] px-4 py-3 rounded-xl flex items-center justify-between font-mono text-sm transition-all cursor-pointer select-none text-left",
                          isSelected
                            ? "bg-primary/10 text-primary font-bold border-l-4 border-primary shadow-2xs"
                            : "text-foreground hover:bg-muted/60 font-medium"
                        )}
                      >
                        <span className="flex items-center gap-2.5">
                          <Clock className={cn("h-4 w-4 shrink-0", isSelected ? "text-primary" : "text-muted-foreground/60")} />
                          <span>{timeOption}</span>
                        </span>
                        {isSelected && (
                          <Check className="h-4 w-4 text-primary shrink-0" />
                        )}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}

// Backwards compatibility alias
export const WheelTimePicker = TimePickerSheet;
