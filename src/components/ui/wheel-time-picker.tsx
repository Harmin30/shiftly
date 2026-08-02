"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Clock, ChevronDown, X, Keyboard, AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Portal } from "./portal";
import { cn } from "@/lib/utils";

export interface WheelTimePickerProps {
  value: string; // e.g. "08:00 AM"
  onChange: (value: string) => void;
  label?: string;
  className?: string;
}

const BASE_HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const BASE_MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const BASE_PERIODS = ["AM", "PM"];

// 50 Loops for infinite scroll physics on Hours and Minutes
const LOOPS = 50;
const MIDDLE_LOOP = Math.floor(LOOPS / 2);

const HOURS = Array.from({ length: LOOPS }, () => BASE_HOURS).flat();
const MINUTES = Array.from({ length: LOOPS }, () => BASE_MINUTES).flat();

/** Item height in pixels — every wheel row is 44px for native touch target */
const ITEM_H = 44;

export function parseTime12(timeStr: string) {
  const match = timeStr?.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) return { hour: "08", minute: "00", period: "AM" };
  let h = String(parseInt(match[1], 10)).padStart(2, "0");
  if (h === "00") h = "12";
  return { hour: h, minute: match[2], period: match[3].toUpperCase() };
}

/**
 * Smart Time Input Parser
 * Accepts shorthand & formatted strings:
 * "9", "09", "915", "0915", "9:15", "09:15", "9pm", "9 pm", "09pm", "09 PM", "915p", "9:15pm", "9:15 PM", "09:15PM"
 * Normalizes to { hour: "09", minute: "15", period: "PM" }
 * Returns null for invalid values (e.g. "29:80", "88 PM", "13 PM", "0 PM", "abcd", "99999", "11:99")
 */
export function parseTypedTime(input: string): { hour: string; minute: string; period: string } | null {
  if (!input || !input.trim()) return null;
  const raw = input.trim().toUpperCase();

  let period = "AM";
  let timePart = raw;

  if (raw.endsWith("PM") || raw.endsWith("P")) {
    period = "PM";
    timePart = raw.replace(/\s*(PM|P)$/, "").trim();
  } else if (raw.endsWith("AM") || raw.endsWith("A")) {
    period = "AM";
    timePart = raw.replace(/\s*(AM|A)$/, "").trim();
  }

  // 1. HH:MM or H:MM (e.g., "9:15", "09:15", "11:45")
  const colonMatch = timePart.match(/^(\d{1,2}):(\d{2})$/);
  if (colonMatch) {
    const h = parseInt(colonMatch[1], 10);
    const m = parseInt(colonMatch[2], 10);
    if (h >= 1 && h <= 12 && m >= 0 && m <= 59) {
      return {
        hour: String(h).padStart(2, "0"),
        minute: String(m).padStart(2, "0"),
        period,
      };
    }
    return null;
  }

  // 2. 3-digit numeric string without colon (e.g. "915" -> 09:15)
  if (timePart.length === 3 && /^\d{3}$/.test(timePart)) {
    const h = parseInt(timePart.slice(0, 1), 10);
    const m = parseInt(timePart.slice(1), 10);
    if (h >= 1 && h <= 12 && m >= 0 && m <= 59) {
      return {
        hour: String(h).padStart(2, "0"),
        minute: String(m).padStart(2, "0"),
        period,
      };
    }
    return null;
  }

  // 3. 4-digit numeric string without colon (e.g. "0915" -> 09:15, "1145" -> 11:45)
  if (timePart.length === 4 && /^\d{4}$/.test(timePart)) {
    const h = parseInt(timePart.slice(0, 2), 10);
    const m = parseInt(timePart.slice(2), 10);
    if (h >= 1 && h <= 12 && m >= 0 && m <= 59) {
      return {
        hour: String(h).padStart(2, "0"),
        minute: String(m).padStart(2, "0"),
        period,
      };
    }
    return null;
  }

  // 4. 1-digit or 2-digit hour only (e.g. "9" -> 09:00, "09" -> 09:00, "12" -> 12:00)
  if (/^\d{1,2}$/.test(timePart)) {
    const h = parseInt(timePart, 10);
    if (h >= 1 && h <= 12) {
      return {
        hour: String(h).padStart(2, "0"),
        minute: "00",
        period,
      };
    }
    return null;
  }

  return null;
}

/** Lightweight haptic feedback trigger helper */
function triggerHaptic() {
  if (typeof window !== "undefined" && "navigator" in window && typeof navigator.vibrate === "function") {
    try {
      navigator.vibrate(8);
    } catch {
      // Ignore on unsupported devices
    }
  }
}

/** Universal Wheel Column — Supports infinite (Hours/Minutes) and finite (AM/PM) scrolling with 3D depth & high adjacent contrast */
function WheelColumn({
  baseItems,
  items,
  selected,
  onSelect,
  isInfinite = true,
}: {
  baseItems: string[];
  items: string[];
  selected: string;
  onSelect: (v: string) => void;
  isInfinite?: boolean;
}) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const scrollTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const isUserInteractingRef = useRef(false);
  const isProgrammaticScrollRef = useRef(false);
  const lastSelectedRef = useRef(selected);

  const baseLen = baseItems.length;

  const handleScrollSettle = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;

    const rawIdx = Math.round(el.scrollTop / ITEM_H);
    const clampedIdx = Math.max(0, Math.min(rawIdx, items.length - 1));
    const baseIdx = clampedIdx % baseLen;
    const newValue = baseItems[baseIdx];

    if (isInfinite) {
      const currentLoop = Math.floor(clampedIdx / baseLen);
      if (currentLoop < 5 || currentLoop > LOOPS - 5) {
        const middleIdx = MIDDLE_LOOP * baseLen + baseIdx;
        isProgrammaticScrollRef.current = true;
        el.scrollTop = middleIdx * ITEM_H;
        setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 50);
      } else {
        const targetScrollTop = clampedIdx * ITEM_H;
        if (Math.abs(el.scrollTop - targetScrollTop) > 1 && !isUserInteractingRef.current) {
          isProgrammaticScrollRef.current = true;
          el.scrollTo({ top: targetScrollTop, behavior: "smooth" });
          setTimeout(() => {
            isProgrammaticScrollRef.current = false;
          }, 120);
        }
      }
    } else {
      const targetScrollTop = clampedIdx * ITEM_H;
      if (Math.abs(el.scrollTop - targetScrollTop) > 1 && !isUserInteractingRef.current) {
        isProgrammaticScrollRef.current = true;
        el.scrollTo({ top: targetScrollTop, behavior: "smooth" });
        setTimeout(() => {
          isProgrammaticScrollRef.current = false;
        }, 120);
      }
    }

    if (newValue && newValue !== lastSelectedRef.current) {
      lastSelectedRef.current = newValue;
      triggerHaptic();
      onSelect(newValue);
    }
  }, [baseItems, baseLen, isInfinite, items.length, onSelect]);

  const onScroll = useCallback(() => {
    if (isProgrammaticScrollRef.current) return;
    if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
    scrollTimeoutRef.current = setTimeout(handleScrollSettle, 80);
  }, [handleScrollSettle]);

  // Sync scroll position when `selected` changes externally or via typing
  useEffect(() => {
    lastSelectedRef.current = selected;
    if (isUserInteractingRef.current) return;

    const el = scrollRef.current;
    if (!el) return;

    const baseIdx = baseItems.indexOf(selected);
    if (baseIdx === -1) return;

    let targetIdx = baseIdx;
    if (isInfinite) {
      const currentIdx = Math.round(el.scrollTop / ITEM_H);
      const currentLoop = Math.max(1, Math.min(Math.floor(currentIdx / baseLen), LOOPS - 2));
      targetIdx = currentLoop * baseLen + baseIdx;
    }

    const targetScrollTop = targetIdx * ITEM_H;

    if (Math.abs(el.scrollTop - targetScrollTop) > 2) {
      isProgrammaticScrollRef.current = true;
      el.scrollTo({ top: targetScrollTop, behavior: "smooth" });
      setTimeout(() => {
        isProgrammaticScrollRef.current = false;
      }, 150);
    }
  }, [selected, baseItems, baseLen, isInfinite]);

  const handleItemClick = (idx: number) => {
    const el = scrollRef.current;
    if (!el) return;

    let targetIdx = idx;
    if (isInfinite) {
      const currentIdx = Math.round(el.scrollTop / ITEM_H);
      const currentLoop = Math.floor(currentIdx / baseLen);
      targetIdx = currentLoop * baseLen + (idx % baseLen);
    }

    isProgrammaticScrollRef.current = true;
    el.scrollTo({ top: targetIdx * ITEM_H, behavior: "smooth" });
    const val = baseItems[idx % baseLen];
    lastSelectedRef.current = val;
    triggerHaptic();
    onSelect(val);

    setTimeout(() => {
      isProgrammaticScrollRef.current = false;
    }, 200);
  };

  const selectedBaseIdx = baseItems.indexOf(selected);

  return (
    <div className="relative flex-1 overflow-hidden h-[220px]" style={{ perspective: "600px" }}>
      {/* Center Selection indicator overlay bar */}
      <div className="pointer-events-none absolute inset-x-1 top-[88px] h-[44px] rounded-lg bg-primary/10 border-y border-primary/35 z-10 shadow-2xs" />

      {/* Top & Bottom gradient fades */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[88px] z-20 bg-gradient-to-b from-card via-card/90 to-transparent" />
      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-[88px] z-20 bg-gradient-to-t from-card via-card/90 to-transparent" />

      {/* Scrollable list with touch-momentum scroll */}
      <div
        ref={scrollRef}
        onScroll={onScroll}
        onTouchStart={() => { isUserInteractingRef.current = true; }}
        onTouchEnd={() => {
          isUserInteractingRef.current = false;
          if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
          scrollTimeoutRef.current = setTimeout(handleScrollSettle, 80);
        }}
        onPointerDown={() => { isUserInteractingRef.current = true; }}
        onPointerUp={() => {
          isUserInteractingRef.current = false;
          if (scrollTimeoutRef.current) clearTimeout(scrollTimeoutRef.current);
          scrollTimeoutRef.current = setTimeout(handleScrollSettle, 80);
        }}
        className="h-full overflow-y-auto scrollbar-none touch-pan-y overscroll-contain snap-y snap-mandatory py-[88px]"
        style={{ WebkitOverflowScrolling: "touch" }}
      >
        {items.map((item, i) => {
          const baseIdx = i % baseLen;
          const isSelected = item === selected;

          // Calculate distance from center for opacity & 3D perspective
          let dist = Math.abs(baseIdx - selectedBaseIdx);
          if (isInfinite) {
            dist = Math.min(dist, baseLen - dist);
          }

          let styleClass = "text-muted-foreground/35 font-normal text-xs scale-85 opacity-35 z-0";
          let transformStyle = "rotateX(30deg) translateZ(-15px)";

          if (isSelected) {
            styleClass = "text-primary font-black text-xl scale-105 opacity-100 z-20 font-mono drop-shadow-2xs";
            transformStyle = "rotateX(0deg) translateZ(0px)";
          } else if (dist === 1) {
            // Adjacent item: 75% opacity, bold & highly readable!
            styleClass = "text-foreground/80 font-bold text-base scale-95 opacity-75 z-10 font-mono";
            transformStyle = "rotateX(15deg) translateZ(-8px)";
          }

          return (
            <div
              key={`${item}-${i}`}
              onClick={() => handleItemClick(baseIdx)}
              style={{ height: ITEM_H, transform: transformStyle }}
              className={cn(
                "flex items-center justify-center snap-center select-none transition-all duration-150 ease-out cursor-pointer min-h-[44px]",
                styleClass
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

  const [typedInput, setTypedInput] = useState<string>(value || "08:00 AM");
  const [isInputInvalid, setIsInputInvalid] = useState<boolean>(false);

  // Sync state when reopened
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen && value) {
      const p = parseTime12(value);
      setSelectedHour(p.hour);
      setSelectedMinute(p.minute);
      setSelectedPeriod(p.period);
      setTypedInput(value);
      setIsInputInvalid(false);
    }
  }

  // Formatted string representing current wheel state
  const formattedSelectedTime = `${selectedHour}:${selectedMinute} ${selectedPeriod}`;

  const handleSelectHour = (h: string) => {
    setSelectedHour(h);
    const updated = `${h}:${selectedMinute} ${selectedPeriod}`;
    setTypedInput(updated);
    setIsInputInvalid(false);
  };

  const handleSelectMinute = (m: string) => {
    setSelectedMinute(m);
    const updated = `${selectedHour}:${m} ${selectedPeriod}`;
    setTypedInput(updated);
    setIsInputInvalid(false);
  };

  const handleSelectPeriod = (p: string) => {
    setSelectedPeriod(p);
    const updated = `${selectedHour}:${selectedMinute} ${p}`;
    setTypedInput(updated);
    setIsInputInvalid(false);
  };

  // Handle manual typing input change & immediate live wheel sync / validation
  const handleTypedInputChange = (inputStr: string) => {
    setTypedInput(inputStr);
    const parsedTyped = parseTypedTime(inputStr);

    if (parsedTyped) {
      setIsInputInvalid(false);
      setSelectedHour(parsedTyped.hour);
      setSelectedMinute(parsedTyped.minute);
      setSelectedPeriod(parsedTyped.period);
    } else {
      // Flag as invalid if user typed 2+ chars to prevent false errors on initial keystroke
      if (inputStr.trim().length >= 2) {
        setIsInputInvalid(true);
      } else {
        setIsInputInvalid(false);
      }
    }
  };

  // Keyboard Escape listener
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setIsOpen(false); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen]);

  const handleConfirm = () => {
    const parsedTyped = parseTypedTime(typedInput);
    if (parsedTyped) {
      const finalTime = `${parsedTyped.hour}:${parsedTyped.minute} ${parsedTyped.period}`;
      onChange(finalTime);
      setIsOpen(false);
    } else {
      // Fallback safely to current valid wheel selection without breaking
      onChange(formattedSelectedTime);
      setIsOpen(false);
    }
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
              className="relative z-10 w-full max-w-[360px] bg-card rounded-t-[28px] sm:rounded-[28px] border border-border shadow-2xl flex flex-col overflow-hidden text-card-foreground animate-in slide-in-from-bottom-6 sm:zoom-in-95 duration-200 select-none"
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
                  className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                  aria-label="Close"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {/* ── Manual Typing Field ── */}
              <div className="px-5 pt-4 pb-2 shrink-0 space-y-1">
                <div className="flex items-center justify-between text-[10px] font-extrabold uppercase tracking-wider text-muted-foreground/70">
                  <span>Type or Scroll Time</span>
                  <span className="flex items-center gap-1 text-primary font-bold">
                    <Keyboard className="w-3 h-3" /> Manual Input
                  </span>
                </div>
                <input
                  type="text"
                  value={typedInput}
                  onChange={(e) => handleTypedInputChange(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleConfirm();
                    }
                  }}
                  placeholder="e.g. 09:15 PM or 9pm"
                  className={cn(
                    "w-full h-12 px-4 rounded-xl border font-mono font-black text-center text-lg text-foreground focus:outline-none shadow-2xs uppercase transition-all",
                    isInputInvalid
                      ? "border-destructive bg-destructive/5 text-destructive focus:ring-2 focus:ring-destructive"
                      : "border-input bg-background focus:ring-2 focus:ring-primary"
                  )}
                />

                {/* Subtle Inline Validation Helper */}
                <div className="min-h-[18px] pt-0.5">
                  {isInputInvalid ? (
                    <span className="text-[11px] font-semibold text-destructive flex items-center gap-1">
                      <AlertCircle className="w-3 h-3 shrink-0" />
                      <span>Invalid time format (e.g. 09:15 PM or 9pm)</span>
                    </span>
                  ) : (
                    <span className="text-[10px] text-muted-foreground/65 block">
                      Formats automatically e.g. <span className="font-mono font-bold">915p</span> → <span className="font-mono font-bold text-foreground">09:15 PM</span>
                    </span>
                  )}
                </div>
              </div>

              {/* ── Wheel Matrix ── */}
              <div className="px-4 pt-1 pb-2 shrink-0">
                {/* Column Headers */}
                <div className="grid grid-cols-3 text-center mb-1">
                  {["HOUR", "MINUTE", "AM / PM"].map((col) => (
                    <span key={col} className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground/60">
                      {col}
                    </span>
                  ))}
                </div>

                {/* 3 Wheel Columns: Infinite Hours & Minutes, Finite AM/PM */}
                <div className="flex items-stretch divide-x divide-border/30 rounded-2xl bg-muted/15 overflow-hidden border border-border/40">
                  <WheelColumn
                    baseItems={BASE_HOURS}
                    items={HOURS}
                    selected={selectedHour}
                    onSelect={handleSelectHour}
                    isInfinite={true}
                  />
                  <WheelColumn
                    baseItems={BASE_MINUTES}
                    items={MINUTES}
                    selected={selectedMinute}
                    onSelect={handleSelectMinute}
                    isInfinite={true}
                  />
                  <WheelColumn
                    baseItems={BASE_PERIODS}
                    items={BASE_PERIODS}
                    selected={selectedPeriod}
                    onSelect={handleSelectPeriod}
                    isInfinite={false}
                  />
                </div>
              </div>

              {/* ── Actions: Cancel & Confirm ── */}
              <div className="px-5 pt-2 pb-5 flex items-center gap-3 shrink-0">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsOpen(false)}
                  className="flex-1 h-12 rounded-xl font-semibold text-sm cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleConfirm}
                  className="flex-1 h-12 rounded-xl font-bold bg-primary text-primary-foreground text-sm shadow-md hover:bg-primary/90 transition-all cursor-pointer active:scale-[0.98]"
                >
                  Done
                </Button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}
