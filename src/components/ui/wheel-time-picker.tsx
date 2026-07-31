"use client";

import { useState, useRef, useEffect } from "react";
import { Clock, Check, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface WheelTimePickerProps {
  value: string; // "08:00 AM"
  onChange: (value: string) => void;
  label?: string;
}

const HOURS = Array.from({ length: 12 }, (_, i) => String(i + 1).padStart(2, "0"));
const MINUTES = Array.from({ length: 60 }, (_, i) => String(i).padStart(2, "0"));
const PERIODS = ["AM", "PM"];

function parseTime12(timeStr: string) {
  const match = timeStr.match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/i);
  if (!match) {
    return { hour: "08", minute: "00", period: "AM" };
  }
  let h = String(parseInt(match[1], 10)).padStart(2, "0");
  if (h === "00") h = "12";
  return {
    hour: h,
    minute: match[2],
    period: match[3].toUpperCase(),
  };
}

export function WheelTimePicker({ value, onChange, label }: WheelTimePickerProps) {
  const [isOpen, setIsOpen] = useState<boolean>(false);
  const parsed = parseTime12(value);

  const [selectedHour, setSelectedHour] = useState<string>(parsed.hour);
  const [selectedMinute, setSelectedMinute] = useState<string>(parsed.minute);
  const [selectedPeriod, setSelectedPeriod] = useState<string>(parsed.period);

  const hourRef = useRef<HTMLDivElement>(null);
  const minRef = useRef<HTMLDivElement>(null);

  const [prevValState, setPrevValState] = useState({ value, isOpen });
  if (value !== prevValState.value || isOpen !== prevValState.isOpen) {
    setPrevValState({ value, isOpen });
    const p = parseTime12(value);
    setSelectedHour(p.hour);
    setSelectedMinute(p.minute);
    setSelectedPeriod(p.period);
  }

  // Scroll active element to middle of container on open
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        if (hourRef.current) {
          const activeEl = hourRef.current.querySelector('[data-selected="true"]');
          activeEl?.scrollIntoView({ block: "center", behavior: "smooth" });
        }
        if (minRef.current) {
          const activeEl = minRef.current.querySelector('[data-selected="true"]');
          activeEl?.scrollIntoView({ block: "center", behavior: "smooth" });
        }
      }, 50);
    }
  }, [isOpen]);

  const handleSelectHour = (h: string) => {
    setSelectedHour(h);
    const newTime = `${h}:${selectedMinute} ${selectedPeriod}`;
    onChange(newTime);
  };

  const handleSelectMinute = (m: string) => {
    setSelectedMinute(m);
    const newTime = `${selectedHour}:${m} ${selectedPeriod}`;
    onChange(newTime);
  };

  const handleSelectPeriod = (p: string) => {
    setSelectedPeriod(p);
    const newTime = `${selectedHour}:${selectedMinute} ${p}`;
    onChange(newTime);
  };

  const formattedSelectedTime = `${selectedHour}:${selectedMinute} ${selectedPeriod}`;

  return (
    <div className="relative">
      {/* Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between min-h-[44px] px-3.5 py-2 rounded-xl border border-input bg-card hover:bg-accent/50 text-foreground transition-all cursor-pointer shadow-2xs font-mono font-bold text-sm"
      >
        <span className="flex items-center gap-2">
          <Clock className="h-4 w-4 text-primary shrink-0" />
          <span>{value || "08:00 AM"}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-muted-foreground transition-transform duration-200" />
      </button>

      {/* Wheel Time Picker Modal Popover */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4 animate-in fade-in-0">
          <div className="w-full max-w-xs bg-card rounded-3xl border border-border p-5 space-y-4 shadow-2xl animate-in zoom-in-95">
            {/* Popover Header */}
            <div className="flex items-center justify-between border-b border-border/40 pb-2">
              <span className="text-xs font-bold text-foreground">
                {label ? `Select ${label}` : "Select Time"}
              </span>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
              >
                <XIcon className="h-3.5 w-3.5" />
              </button>
            </div>

            {/* Column Labels */}
            <div className="grid grid-cols-3 text-center">
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                HOUR
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                MINUTE
              </span>
              <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                PERIOD
              </span>
            </div>

            {/* 3 Wheel Columns Matrix */}
            <div className="grid grid-cols-3 gap-1 bg-muted/20 rounded-2xl p-2 border border-border/40 h-48">
              {/* Column 1: Hour Wheel */}
              <div
                ref={hourRef}
                className="overflow-y-auto scrollbar-none py-16 space-y-1 text-center"
              >
                {HOURS.map((h) => {
                  const isSelected = h === selectedHour;
                  return (
                    <button
                      key={h}
                      type="button"
                      data-selected={isSelected}
                      onClick={() => handleSelectHour(h)}
                      className={`w-full py-1.5 rounded-xl font-mono text-sm transition-all cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-foreground font-bold shadow-xs scale-105"
                          : "text-muted-foreground hover:text-foreground font-medium opacity-60 hover:opacity-100"
                      }`}
                    >
                      {h}
                    </button>
                  );
                })}
              </div>

              {/* Column 2: Minute Wheel */}
              <div
                ref={minRef}
                className="overflow-y-auto scrollbar-none py-16 space-y-1 text-center"
              >
                {MINUTES.map((m) => {
                  const isSelected = m === selectedMinute;
                  return (
                    <button
                      key={m}
                      type="button"
                      data-selected={isSelected}
                      onClick={() => handleSelectMinute(m)}
                      className={`w-full py-1.5 rounded-xl font-mono text-sm transition-all cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-foreground font-bold shadow-xs scale-105"
                          : "text-muted-foreground hover:text-foreground font-medium opacity-60 hover:opacity-100"
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>

              {/* Column 3: Period Wheel (AM / PM) */}
              <div className="flex flex-col justify-center space-y-2 py-4">
                {PERIODS.map((p) => {
                  const isSelected = p === selectedPeriod;
                  return (
                    <button
                      key={p}
                      type="button"
                      onClick={() => handleSelectPeriod(p)}
                      className={`w-full py-2 rounded-xl font-bold text-xs transition-all cursor-pointer ${
                        isSelected
                          ? "bg-primary text-primary-foreground shadow-xs scale-105"
                          : "bg-muted/40 text-muted-foreground hover:text-foreground hover:bg-muted font-semibold"
                      }`}
                    >
                      {p}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Bottom Preview Bar */}
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-muted/40 border border-border/40 text-xs">
              <span className="flex items-center gap-1 font-semibold text-muted-foreground">
                <Clock className="h-3.5 w-3.5 text-primary" /> Selected:
              </span>
              <span className="font-mono font-extrabold text-primary text-sm">
                {formattedSelectedTime}
              </span>
            </div>

            {/* Confirm CTA */}
            <Button
              size="sm"
              onClick={() => setIsOpen(false)}
              className="w-full h-10 rounded-xl font-bold bg-primary text-primary-foreground gap-1.5 cursor-pointer shadow-xs"
            >
              <Check className="h-4 w-4" />
              <span>Set Time</span>
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function XIcon(props: React.SVGProps<SVGSVGElement>) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="14"
      height="14"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <line x1="18" y1="6" x2="6" y2="18" />
      <line x1="6" y1="6" x2="18" y2="18" />
    </svg>
  );
}
