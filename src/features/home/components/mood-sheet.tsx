"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { Input } from "@/components/ui/input";
import type { PersonalShift, ShiftMood } from "@/lib/store/types";
import { X, Clock, Building2, CheckCircle2 } from "lucide-react";
import { calculateWorkedDurationString } from "../utils/time-utils";
import { getDepartmentTimeline } from "@/features/activity/utils/activity-utils";
import { formatDeterministicTime } from "@/lib/utils";

export interface MoodSheetProps {
  isOpen: boolean;
  onClose: () => void;
  shift?: PersonalShift;
  initialMood?: ShiftMood;
  initialNotes?: string;
  onSave: (mood: ShiftMood, notes?: string) => void;
}

const MOOD_OPTIONS: { value: ShiftMood; emoji: string; label: string }[] = [
  { value: "great", emoji: "😀", label: "Great" },
  { value: "good", emoji: "😊", label: "Good" },
  { value: "normal", emoji: "😐", label: "Normal" },
  { value: "tough", emoji: "😔", label: "Tough" },
  { value: "exhausting", emoji: "😫", label: "Exhausting" },
];

export function MoodSheet({
  isOpen,
  onClose,
  shift,
  initialMood,
  initialNotes = "",
  onSave,
}: MoodSheetProps) {
  const [selectedMood, setSelectedMood] = useState<ShiftMood | undefined>(initialMood || "good");
  const [notes, setNotes] = useState<string>(initialNotes);

  if (!isOpen) return null;

  const nowTime = formatDeterministicTime(new Date());
  const workedDuration = shift
    ? calculateWorkedDurationString(
        shift.actualStart || shift.scheduledStart,
        shift.actualEnd || nowTime,
        shift.breakMinutes || 0
      )
    : "8h";

  const timeline = shift ? getDepartmentTimeline(shift) : [];

  const handleSave = () => {
    if (selectedMood) {
      onClose();
      onSave(selectedMood, notes);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10 max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-border/40 pb-3">
          <div>
            <Heading variant="h4" className="text-lg font-black text-foreground flex items-center gap-2">
              <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
              <span>Shift Summary & Reflection</span>
            </Heading>
            <Text variant="caption" muted className="text-xs">
              Review your shift details and record your post-shift mood.
            </Text>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Shift Summary Section */}
        {shift && (
          <div className="rounded-2xl bg-muted/30 border border-border/60 p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="space-y-0.5">
                <span className="text-xs font-bold text-foreground">
                  {shift.shiftName || `${shift.department} Shift`}
                </span>
                <p className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Building2 className="h-3 w-3 text-primary shrink-0" />
                  <span>{shift.hospital}</span>
                </p>
              </div>
              <div className="text-right">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground block">
                  Hours Worked
                </span>
                <span className="text-sm font-mono font-black text-primary">
                  {workedDuration}
                </span>
              </div>
            </div>

            {/* Department Timeline */}
            {timeline.length > 0 && (
              <div className="pt-2 border-t border-border/30 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">
                  Department Timeline
                </span>
                <div className="space-y-1 rounded-xl bg-background/60 p-2 text-xs font-mono">
                  {timeline.map((seg) => (
                    <div key={seg.id} className="flex items-center justify-between">
                      <span className="font-bold text-foreground">{seg.department}</span>
                      <span className="text-muted-foreground">{seg.startTime} → {seg.endTime}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Mood Selection Section */}
        <div className="space-y-2">
          <label className="text-xs font-bold text-foreground block">
            How was your shift overall?
          </label>
          <div className="grid grid-cols-5 gap-2">
            {MOOD_OPTIONS.map((opt) => {
              const isSelected = selectedMood === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setSelectedMood(opt.value)}
                  className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all cursor-pointer ${
                    isSelected
                      ? "border-primary bg-primary/10 scale-105 shadow-xs"
                      : "border-border/60 hover:bg-accent hover:border-border"
                  }`}
                >
                  <span className="text-2xl">{opt.emoji}</span>
                  <span className="text-[10px] font-bold text-muted-foreground mt-1 capitalize truncate">
                    {opt.label}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Optional Notes */}
        <div className="space-y-1.5">
          <label className="text-xs font-semibold text-muted-foreground block">
            Shift Notes (Optional)
          </label>
          <Input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything worth remembering from this shift?"
            className="min-h-[44px] rounded-xl text-sm"
          />
        </div>

        {/* Primary CTA */}
        <div className="pt-1">
          <Button
            size="lg"
            onClick={handleSave}
            className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2"
          >
            <Clock className="h-4 w-4" />
            <span>Confirm &amp; End Shift</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
