"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { Input } from "@/components/ui/input";
import type { ShiftMood } from "@/lib/store/types";
import { X } from "lucide-react";

export interface MoodSheetProps {
  isOpen: boolean;
  onClose: () => void;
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
  initialMood,
  initialNotes = "",
  onSave,
}: MoodSheetProps) {
  const [selectedMood, setSelectedMood] = useState<ShiftMood | undefined>(initialMood || "good");
  const [notes, setNotes] = useState<string>(initialNotes);

  if (!isOpen) return null;

  const handleSave = () => {
    if (selectedMood) {
      onClose();
      onSave(selectedMood, notes);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0">
      <div className="w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <Heading variant="h4" className="text-lg font-bold text-foreground">
              How was your shift?
            </Heading>
            <Text variant="caption" muted className="text-xs">
              Log how you feel post-shift for your personal journal.
            </Text>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* 5 Emoji Choices */}
        <div className="grid grid-cols-5 gap-2 pt-2">
          {MOOD_OPTIONS.map((opt) => {
            const isSelected = selectedMood === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSelectedMood(opt.value)}
                className={`flex flex-col items-center justify-center p-3 rounded-2xl border transition-all cursor-pointer ${
                  isSelected
                    ? "border-primary bg-primary/10 scale-105 shadow-sm"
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

        {/* Optional Notes */}
        <div className="space-y-1.5 pt-1">
          <label className="text-xs font-semibold text-muted-foreground block">
            Shift Notes (Optional)
          </label>
          <Input
            type="text"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Anything worth remembering today?"
            className="min-h-[44px] rounded-xl text-sm"
          />
        </div>

        {/* Primary CTA */}
        <div className="pt-2">
          <Button
            size="lg"
            onClick={handleSave}
            className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2"
          >
            <span>Save Shift</span>
          </Button>
        </div>
      </div>
    </div>
  );
}
