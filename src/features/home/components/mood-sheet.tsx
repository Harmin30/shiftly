"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import confetti from "canvas-confetti";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { Input } from "@/components/ui/input";
import { Portal } from "@/components/ui/portal";
import type { PersonalShift, ShiftMood } from "@/lib/store/types";
import { X, Clock, Building2, CheckCircle2, Loader2 } from "lucide-react";
import { formatHumanDurationFromSeconds } from "../utils/time-utils";
import { ShiftTimingEngine } from "@/features/shifts/utils/shift-timing-engine";
import { getDepartmentTimeline } from "@/features/activity/utils/activity-utils";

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

const APPRECIATION_MESSAGES = [
  "Great work today.",
  "Thanks for everything you do.",
  "Another shift successfully completed.",
  "Your work makes a difference.",
  "Take some time to recharge.",
  "Ready for your next shift whenever you are.",
  "Thanks for taking care of patients.",
  "Well done on completing your shift.",
];

function getContextualMessage(shift?: PersonalShift): string {
  if (!shift) {
    return APPRECIATION_MESSAGES[0];
  }

  const workedSec = ShiftTimingEngine.getWorkedDurationSeconds(shift);
  const hours = workedSec / 3600;
  const dept = (shift.department || "").toUpperCase();

  if (hours >= 10) {
    return "That was a long day. Hope you get some well-earned rest.";
  }

  if (dept.includes("ICU") || dept.includes("INTENSIVE")) {
    return "Another ICU shift completed. Well done.";
  }

  const isNight =
    shift.shiftType === "night" ||
    (shift.scheduledStart && (parseInt(shift.scheduledStart, 10) >= 20 || parseInt(shift.scheduledStart, 10) < 6));
  if (isNight) {
    return "Thanks for taking care of patients through the night.";
  }

  const seed = (shift.id || "default").split("").reduce((acc, c) => acc + c.charCodeAt(0), 0);
  return APPRECIATION_MESSAGES[seed % APPRECIATION_MESSAGES.length];
}

const MICRO_PARTICLES = Array.from({ length: 8 }).map((_, i) => {
  const angle = (i * 45) * (Math.PI / 180);
  const distance = 24;
  return {
    id: i,
    x: Math.round(Math.cos(angle) * distance),
    y: Math.round(Math.sin(angle) * distance),
  };
});

type Phase = "editing" | "submitting" | "success" | "closing";

/**
 * Synthesizes the iconic, cheerful Google Pay / Order Placement payment success chime (<220ms).
 * Step 1: A5 (880 Hz) at t=0ms
 * Step 2: C#6 (1108.7 Hz) at t=40ms
 * Step 3: Bright A6 (1760 Hz) + E6 (1318.5 Hz) peak payment ping at t=80ms
 */
function playGooglePaymentSuccessChime() {
  try {
    const AudioContextClass =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;

    if (!AudioContextClass) return;

    const ctx = new AudioContextClass();
    if (ctx.state === "suspended") {
      ctx.resume();
    }

    const now = ctx.currentTime;
    const duration = 0.22; // 220 ms

    // Note 1 (t = 0ms): A5 (880 Hz)
    const osc1 = ctx.createOscillator();
    const gain1 = ctx.createGain();
    osc1.type = "sine";
    osc1.frequency.setValueAtTime(880, now);
    gain1.gain.setValueAtTime(0.12, now);
    gain1.gain.exponentialRampToValueAtTime(0.0001, now + 0.10);
    osc1.connect(gain1);
    gain1.connect(ctx.destination);
    osc1.start(now);
    osc1.stop(now + 0.10);

    // Note 2 (t = 40ms): C#6 (1108.7 Hz)
    const osc2 = ctx.createOscillator();
    const gain2 = ctx.createGain();
    osc2.type = "sine";
    osc2.frequency.setValueAtTime(1108.7, now + 0.04);
    gain2.gain.setValueAtTime(0, now);
    gain2.gain.setValueAtTime(0.14, now + 0.04);
    gain2.gain.exponentialRampToValueAtTime(0.0001, now + 0.14);
    osc2.connect(gain2);
    gain2.connect(ctx.destination);
    osc2.start(now + 0.04);
    osc2.stop(now + 0.14);

    // Note 3 - Peak Payment Ping (t = 80ms): Bright High A6 (1760 Hz) + E6 (1318.5 Hz)
    const osc3a = ctx.createOscillator();
    const osc3b = ctx.createOscillator();
    const gain3 = ctx.createGain();

    osc3a.type = "sine";
    osc3b.type = "sine";
    osc3a.frequency.setValueAtTime(1760, now + 0.08);
    osc3b.frequency.setValueAtTime(1318.5, now + 0.08);

    gain3.gain.setValueAtTime(0, now);
    gain3.gain.setValueAtTime(0.18, now + 0.08);
    gain3.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc3a.connect(gain3);
    osc3b.connect(gain3);
    gain3.connect(ctx.destination);

    osc3a.start(now + 0.08);
    osc3b.start(now + 0.08);
    osc3a.stop(now + duration);
    osc3b.stop(now + duration);

    setTimeout(() => {
      ctx.close().catch(() => {});
    }, 300);
  } catch {
    // Fail gracefully if audio is blocked or unavailable
  }
}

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
  const [phase, setPhase] = useState<Phase>("editing");
  const shouldReduceMotion = useReducedMotion();
  const iconRef = useRef<HTMLDivElement>(null);

  // Reset internal state on sheet open
  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setPhase("editing");
      setSelectedMood(initialMood || "good");
      setNotes(initialNotes);
    }
  }

  const contextualMessage = useMemo(() => getContextualMessage(shift), [shift]);

  // Synchronized Completion Effects: Chime, 25ms Haptics, and Confetti Burst
  useEffect(() => {
    if (phase !== "success") return;

    // Wait 250ms for DOM element mount and checkmark animation placement
    const timer = setTimeout(() => {
      // 1. Play Google Pay / Order Placement Success Chime
      playGooglePaymentSuccessChime();

      // 2. Trigger 25ms Haptic Vibration on Checkmark Completion
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(25);
        } catch {
          // ignore unsupported vibration
        }
      }

      // 3. Emit Confetti directly from checkmark base (lower positioning)
      if (!shouldReduceMotion) {
        let origin = { x: 0.5, y: 0.65 }; // Default lower origin fallback
        if (iconRef.current) {
          const rect = iconRef.current.getBoundingClientRect();
          if (rect.width > 0 && rect.height > 0) {
            origin = {
              x: (rect.left + rect.width / 2) / window.innerWidth,
              y: (rect.top + rect.height * 0.65) / window.innerHeight, // Positioned right at checkmark base
            };
          }
        }

        const colors = ["#3b82f6", "#10b981", "#ffffff", "#e5e7eb", "#f59e0b"];

        // Burst 1: Initial upward/outward burst starting directly from checkmark base
        confetti({
          particleCount: 28,
          angle: 90,
          spread: 100,
          startVelocity: 26,
          ticks: 160,
          gravity: 0.8,
          scalar: 0.7,
          colors,
          origin,
          disableForReducedMotion: true,
        });

        // Burst 2: Wide-angle secondary spread 100ms later
        setTimeout(() => {
          confetti({
            particleCount: 16,
            angle: 90,
            spread: 120,
            startVelocity: 22,
            ticks: 160,
            gravity: 0.85,
            scalar: 0.65,
            colors,
            origin,
            disableForReducedMotion: true,
          });
        }, 100);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [phase, shouldReduceMotion]);

  if (!isOpen) return null;

  const workedDuration = shift
    ? formatHumanDurationFromSeconds(ShiftTimingEngine.getWorkedDurationSeconds(shift))
    : "—";

  const timeline = shift ? getDepartmentTimeline(shift) : [];

  const isSubmitting = phase === "submitting";
  const isSuccess = phase === "success";
  const isClosing = phase === "closing";
  const isDisabled = isSubmitting || isSuccess || isClosing;

  const handleSave = () => {
    if (!selectedMood || isDisabled) return;

    setPhase("submitting");

    setTimeout(() => {
      if (typeof window !== "undefined" && "vibrate" in navigator) {
        try {
          navigator.vibrate(20);
        } catch {
          // ignore unsupported
        }
      }

      setPhase("success");

      setTimeout(() => {
        setPhase("closing");

        setTimeout(() => {
          onSave(selectedMood, notes);
          onClose();
        }, 250);
      }, 1600);
    }, 300);
  };

  return (
    <Portal>
      <div
        className={`fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in-0 transition-opacity duration-250 ${
          isClosing ? "opacity-0" : "opacity-100"
        }`}
      >
        {/* ── Single floating modal surface ── identical to original ── */}
        <div
          className={`w-full max-w-md bg-card rounded-t-3xl sm:rounded-3xl border border-border p-6 space-y-5 shadow-2xl animate-in slide-in-from-bottom-10 max-h-[90vh] overflow-y-auto transition-transform duration-250 ease-out ${
            isClosing ? "scale-95" : "scale-100"
          }`}
        >
          {/* Animated content swap — only the children change, never the card */}
          <AnimatePresence mode="wait">
            {isSuccess ? (
              /* ── Success state rendered inside the same card body ── */
              <motion.div
                key="success"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
                className="flex flex-col items-center justify-center text-center py-10 space-y-5"
              >
                {/* Success Icon Container */}
                <div ref={iconRef} className="relative flex items-center justify-center w-28 h-28">
                  {/* Soft Radial Light Glow (<15% opacity) */}
                  <div className="absolute inset-0 rounded-full bg-emerald-500/10 blur-xl pointer-events-none" />

                  {/* Micro Confetti Particles around Checkmark Only */}
                  {!shouldReduceMotion &&
                    MICRO_PARTICLES.map((p) => (
                      <motion.span
                        key={p.id}
                        initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                        animate={{ x: p.x, y: p.y, opacity: 0, scale: 0.3 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
                        className="absolute h-1.5 w-1.5 rounded-full bg-emerald-400 pointer-events-none"
                      />
                    ))}

                  {/* Floating Sparkles */}
                  {!shouldReduceMotion && (
                    <>
                      <motion.span
                        initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                        animate={{ opacity: 0.85, scale: 1, x: -16, y: -16 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.3 }}
                        className="absolute text-emerald-400 pointer-events-none"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                        </svg>
                      </motion.span>
                      <motion.span
                        initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                        animate={{ opacity: 0.85, scale: 1, x: 16, y: -14 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.35 }}
                        className="absolute text-emerald-400 pointer-events-none"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                        </svg>
                      </motion.span>
                      <motion.span
                        initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                        animate={{ opacity: 0.85, scale: 1, x: -14, y: 16 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.4 }}
                        className="absolute text-emerald-400 pointer-events-none"
                      >
                        <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24">
                          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                        </svg>
                      </motion.span>
                      <motion.span
                        initial={{ opacity: 0, scale: 0, x: 0, y: 0 }}
                        animate={{ opacity: 0.85, scale: 1, x: 16, y: 16 }}
                        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: 0.45 }}
                        className="absolute text-emerald-400 pointer-events-none"
                      >
                        <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24">
                          <path d="M12 0L14.59 9.41L24 12L14.59 14.59L12 24L9.41 14.59L0 12L9.41 9.41L12 0Z" />
                        </svg>
                      </motion.span>
                    </>
                  )}

                  {/* SVG Circle & Checkmark */}
                  <svg className="w-24 h-24 overflow-visible" viewBox="0 0 100 100">
                    <circle
                      cx="50" cy="50" r="42"
                      fill="none"
                      stroke="rgba(16, 185, 129, 0.15)"
                      strokeWidth="4"
                    />
                    <motion.circle
                      cx="50" cy="50" r="42"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="4"
                      strokeLinecap="round"
                      initial={{ pathLength: 0, scale: shouldReduceMotion ? 1 : 0.88 }}
                      animate={{ pathLength: 1, scale: 1 }}
                      transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
                    />
                    <motion.path
                      d="M32 50 L44 62 L68 38"
                      fill="none"
                      stroke="#10b981"
                      strokeWidth="5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      initial={{ pathLength: 0, opacity: 0 }}
                      animate={{ pathLength: 1, opacity: 1 }}
                      transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.2 }}
                    />
                  </svg>
                </div>

                {/* Appreciation Message */}
                <motion.div
                  initial={{ opacity: 0, y: shouldReduceMotion ? 0 : 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3, delay: 0.25 }}
                  className="space-y-1.5"
                >
                  <Heading variant="h3" className="text-2xl font-black text-foreground tracking-tight">
                    Shift Complete
                  </Heading>
                  <Text variant="caption" className="text-sm font-medium text-muted-foreground max-w-xs leading-relaxed">
                    {contextualMessage}
                  </Text>
                </motion.div>
              </motion.div>
            ) : (
              /* ── Original form content – pixel-perfect, untouched layout ── */
              <motion.div
                key="form"
                initial={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                {/* Header */}
                <div className="flex items-center justify-between border-b border-border/40 pb-3">
                  <div>
                    <Heading variant="h4" className="text-lg font-black text-foreground flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-emerald-500 shrink-0" />
                      <span>Shift Summary &amp; Reflection</span>
                    </Heading>
                    <Text variant="caption" muted className="text-xs">
                      Review your shift details and record your post-shift mood.
                    </Text>
                  </div>
                  <button
                    type="button"
                    onClick={onClose}
                    disabled={isDisabled}
                    className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground cursor-pointer shrink-0 disabled:opacity-50 disabled:cursor-not-allowed"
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
                          disabled={isDisabled}
                          onClick={() => setSelectedMood(opt.value)}
                          className={`flex flex-col items-center justify-center p-2.5 rounded-2xl border transition-all cursor-pointer disabled:cursor-not-allowed ${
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
                    disabled={isDisabled}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Anything worth remembering from this shift?"
                    className="min-h-[44px] rounded-xl text-sm disabled:opacity-50"
                  />
                </div>

                {/* Primary CTA */}
                <div className="pt-1">
                  <Button
                    size="lg"
                    disabled={isDisabled}
                    onClick={handleSave}
                    className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2 disabled:cursor-not-allowed"
                  >
                    {isSubmitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin shrink-0" />
                        <span>Ending Shift...</span>
                      </>
                    ) : (
                      <>
                        <Clock className="h-4 w-4 shrink-0" />
                        <span>Confirm &amp; End Shift</span>
                      </>
                    )}
                  </Button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </Portal>
  );
}
