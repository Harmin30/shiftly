"use client";

import { useState, useRef, useEffect, useMemo, useCallback } from "react";
import { Clock, ChevronDown, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Portal } from "./portal";
import { cn } from "@/lib/utils";

export interface WheelTimePickerProps {
  value: string; // "08:00 AM"
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const PERIODS = ["AM", "PM"];

/** Item height in pixels — every wheel row is this tall */
const ITEM_H = 44;

/** Number of phantom padding rows above and below items for smooth flicking */
const PADDING = 3;

function parseTime12(timeStr: string) {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { hour: "08", minute: "00", period: "AM" };
  let h = String(parseInt(match[1], 10)).padStart(2, "0");
  if (h === "00") h = "12";
  return { hour: h, minute: match[2], period: match[3].toUpperCase() };
}

/** Lightweight haptic trigger helper */
function triggerHaptic() {
  if (typeof window !== "undefined" && "navigator" in window && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(10);
    } catch {
      // Ignore failure on unsupported devices or missing permissions
    }
  }
}

/** A single column — handles independent native momentum scroll & snap */
function WheelColumn({
  items,
  selected,
  onSelect,
}: {
  items: string[];
  selected: string;
  onSelect: (v: string) => void;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isUserInteractingRef = useRef(false);
  const isProgrammaticScrollRef = useRef(false);
  const lastSelectedRef = useRef(selected);
  const mountedRef = useRef(false);

  // Keep padded list of items with top & bottom phantom rows
  const padded = useMemo(
    () => [...Array(PADDING).fill(""), ...items, ...Array(PADDING).fill("")],
    [items]
  );

  // Handler executed when scrolling has completely settled
  const handleScrollSettle = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    // Calculate item index corresponding to scroll position
    const rawIdx = Math.round(el.scrollTop / ITEM_H) - 1;
    const clampedIdx = Math.max(0, Math.min(rawIdx, items.length - 1));
    const newValue = items[clampedIdx];

    // If user scrolled into phantom buffer padding, smoothly snap back to nearest valid item
    const targetScrollTop = (clampedIdx + 1) * ITEM_H;
    if (Math.abs(el.scrollTop - targetScrollTop) > 1 && !isUserInteractingRef.current) {
      isProgrammaticScrollRef.current = true;
      el.scrollTo({ top: targetScrollTop, behavior: "smooth" });
      setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 150);
    }

    if (newValue && newValue !== lastSelectedRef.current) {
      lastSelectedRef.current = newValue;
      triggerHaptic();
      onSelect(newValue);
    }
  }, [items, onSelect]);

  // Debounced scroll listener for 60 FPS uninhibited native scrolling
  const onScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;

    if (scrollTimeoutRef.current) {
      clearTimeout(scrollTimeoutRef.current);
    }

    scrollTimeoutRef.current = setTimeout(() => {
      handleScrollSettle();
    }, 100);
  }, [handleScrollSettle]);

  // Attach native scrollend listener for modern mobile browsers
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;

    const handleScrollEnd = () => {
      if (scrollTimeoutRef.current) {
        clearTimeout(scrollTimeoutRef.current);
      }
      handleScrollSettle();
    };

    el.addEventListener("scrollend", handleScrollEnd, { passive: true });
    return () => {
      el.removeEventListener("scrollend", handleScrollEnd);
    };
  }, [handleScrollSettle]);

  // Sync scroll position when `selected` changes externally or on mount
  useEffect(() => {
    lastSelectedRef.current = selected;
    if (isUserInteractingRef.current) return;

    const el = scrollRef.current;
    if (!el) return;

    const idx = items.indexOf(selected);
    if (idx === -1) return;

    const targetScrollTop = (idx + 1) * ITEM_H;

    // Only scroll if position is noticeably different to prevent interrupting momentum
    if (Math.abs(el.scrollTop - targetScrollTop) > 2) {
      isProgrammaticScrollRef.current = true;
      const behavior = mountedRef.current ? "smooth" : "instant";
      el.scrollTo({ top: targetScrollTop, behavior });
      setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 200);
    }

    if (!mountedRef.current) {
      mountedRef.current = true;
    }
  }, [selected, items]);

  // Handle direct item click
  const handleItemClick = (item: string, itemIdx: number) => {
    if (!item) return;
    const el = scrollRef.current;
    if (!el) return;

    const targetScrollTop = (itemIdx + 1) * ITEM_H;
    isProgrammaticScrollRef.current = true;
    el.scrollTo({ top: targetScrollTop, behavior: "smooth" });
    lastSelectedRef.current = item;
    triggerHaptic();
    onSelect(item);

    setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 250);
  };

  return (
    <div className="relative flex-1 overflow-hidden">
      {/* Top fade gradient */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-16 z-10 bg-gradient-to-b from-card via-card/80 to-transparent" />
      {/* Bottom fade gradient */}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-16 z-10 bg-gradient-to-t from-card via-card/80 to-transparent" />

      {/* Scrollable list */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        onTouchStart={() => {
          isUserInteractingRef.current = true;
        }}
        onTouchEnd={() => {
          isUserInteractingRef.current = false;
          if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
          scrollTimeoutRef.current = setTimeout(handleScrollSettle, 90);
        }}
        onTouchCancel={() => {
          isUserInteractingRef.current = false;
        }}
        onPointerDown={() => {
          isUserInteractingRef.current = true;
        }}
        onPointerUp={() => {
          isUserInteractingRef.current = false;
          if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
          scrollTimeoutRef.current = setTimeout(handleScrollSettle, 90);
        }}
        className="h-full overflow-y-auto scrollbar-none touch-pan-y overscroll-contain snap-y snap-mandatory"
        style={{
          WebkitOverflowScrolling: "touch",
          scrollBehavior: "smooth",
        }}
      >
        {padded.map((item, i) => {
          const itemIndex = i - PADDING;
          const isSelected = item === selected && item !== "";
          const isEmpty = item === "";
          return (
            <div
              key={`${item}-${i}`}
              onClick={() => handleItemClick(item, itemIndex)}
              style={{ height: ITEM_H }}
              className={cn(
                "flex items-center justify-center snap-center select-none transition-all duration-200 ease-out",
                isEmpty ? "pointer-events-none opacity-0" : "cursor-pointer",
                isSelected
                  ? "text-primary font-bold text-lg scale-100 opacity-100"
                  : "text-muted-foreground/45 font-medium text-sm scale-95 opacity-60 hover:opacity-80"
              )}
            >
              {item}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function WheelTimePicker({ value, onChange, label, className }: WheelTimePickerProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const parsed = parseTime12(value);

  const [selectedHour, setSelectedHour] = useState<string>(parsed.hour);
  const [selectedMinute, setSelectedMinute] = useState<string>(parsed.minute);
  const [selectedPeriod, setSelectedPeriod] = useState<string>(parsed.period);

  // Sync state when reopened
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen && value) {
      const p = parseTime12(value);
      setSelectedHour(p.hour);
      setSelectedMinute(p.minute);
      setSelectedPeriod(p.period);
    }
  }


  // Keyboard Escape
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const formattedSelectedTime = useMemo(
    () => `${selectedHour}:${selectedMinute} ${selectedPeriod}`,
    [selectedHour, selectedMinute, selectedPeriod]
  );

  const handleConfirm = () => {
    onChange(formattedSelectedTime);
    setIsOpen(false);
  };

  return (
    <div className={cn("relative", className)}>
      {/* Trigger */}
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
        <ChevronDown className="h-4 w-4 text-muted-foreground shrink-0" />
      </button>

      {isOpen && (
        <Portal>
          <div
            role="dialog"
            aria-modal="true"
            aria-label={label ? `Select ${label}` : "Select Time"}
            className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/60 backdrop-blur-xs animate-in fade-in-0 duration-200"
          >
            {/* Backdrop */}
            <div className="absolute inset-0" onClick={() => setIsOpen(false)} aria-hidden="true" />

            {/* Sheet */}
            <div
              onPointerDown={(e) => e.stopPropagation()}
              onTouchStart={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              className="relative z-10 w-full max-w-[340px] bg-card rounded-t-[24px] sm:rounded-[24px] border border-border shadow-2xl flex flex-col overflow-hidden text-card-foreground animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200 select-none"
            >
              {/* ── Header ── */}
              <div className="flex items-center justify-between px-5 pt-4 pb-3 border-b border-border/40 shrink-0">
                <div className="flex items-center gap-2 text-foreground font-bold text-sm">
                  <div className="p-1.5 rounded-full bg-primary/10 text-primary">
                    <Clock className="w-4 h-4" />
                  </div>
                  <span>{label ? `Select ${label}` : "Select Time"}</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              {/* ── Live Preview Card ── */}
              <div className="px-5 pt-3 pb-2 shrink-0">
                <div className="text-[9px] font-extrabold uppercase tracking-widest text-muted-foreground/70 mb-1">
                  {(label || "Start Time").toUpperCase()}
                </div>
                <div className="flex items-center justify-between px-4 py-2.5 rounded-xl border border-border/70 bg-background/80 font-mono font-bold text-base text-foreground shadow-2xs">
                  <span>{formattedSelectedTime}</span>
                  <Clock className="w-3.5 h-3.5 text-muted-foreground/50" />
                </div>
              </div>

              {/* ── Wheel Matrix ── */}
              <div className="px-4 pb-1 shrink-0">
                {/* Column Labels */}
                <div className="grid grid-cols-3 text-center mb-1">
                  {["HOUR", "MIN", "PERIOD"].map((col) => (
                    <span key={col} className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">
                      {col}
                    </span>
                  ))}
                </div>

                {/* 3 Columns */}
                <div className="flex items-stretch divide-x divide-border/30 rounded-xl bg-muted/10 overflow-hidden border border-border/40" style={{ height: ITEM_H * 5 }}>
                  <WheelColumn items={HOURS} selected={selectedHour} onSelect={setSelectedHour} />
                  <WheelColumn items={MINUTES} selected={selectedMinute} onSelect={setSelectedMinute} />
                  <WheelColumn items={PERIODS} selected={selectedPeriod} onSelect={setSelectedPeriod} />
                </div>
              </div>

              {/* ── Summary & Confirm ── */}
              <div className="px-5 pt-2 pb-5 space-y-3 shrink-0">
                <div className="flex items-center justify-between px-4 py-2.5 rounded-xl bg-muted/25 border border-border/40 text-xs">
                  <span className="flex items-center gap-1.5 text-muted-foreground font-semibold">
                    <Clock className="w-3.5 h-3.5 text-primary" /> Selected:
                  </span>
                  <span className="font-mono font-extrabold text-primary text-sm">{formattedSelectedTime}</span>
                </div>
                <Button
                  onClick={handleConfirm}
                  className="w-full h-11 rounded-xl font-bold bg-primary text-primary-foreground text-sm shadow-md hover:bg-primary/90 transition-all cursor-pointer active:scale-[0.98]"
                >
                  Confirm
                </Button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}
