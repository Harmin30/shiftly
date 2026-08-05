import { motion } from "framer-motion";
import type { PersonalShift, LeaveEntry } from "@/lib/store/types";
import type { CalendarDay } from "../utils/calendar-utils";
import { ShiftIndicator } from "./shift-indicator";

export interface DayCellProps {
  day: CalendarDay;
  shifts?: PersonalShift[];
  shift?: PersonalShift;
  leave?: LeaveEntry;
  isSelected: boolean;
  onSelect: (day: CalendarDay) => void;
}

export function DayCell({ day, shifts, shift, leave, isSelected, onSelect }: DayCellProps) {
  const { dayNumber, isCurrentMonth, isToday } = day;

  return (
    <button
      type="button"
      onClick={() => onSelect(day)}
      className="relative min-h-[48px] w-full rounded-2xl flex flex-col items-center justify-between p-1 transition-all duration-150 cursor-pointer select-none active:scale-95 hover:bg-muted/30"
    >
      {/* Day Number Circle */}
      {isSelected ? (
        <motion.span
          layoutId="month-day-selected"
          className="relative z-10 flex h-8 w-8 items-center justify-center rounded-full text-xs font-black bg-primary text-primary-foreground shadow-sm"
          transition={{ type: "spring", stiffness: 500, damping: 35 }}
        >
          {dayNumber}
        </motion.span>
      ) : isToday ? (
        <span className="relative flex h-8 w-8 items-center justify-center rounded-full text-xs font-bold bg-primary/10 text-primary transition-all duration-150">
          {dayNumber}
          <span className="absolute -bottom-1 h-1 w-1 rounded-full bg-primary" />
        </span>
      ) : (
        <span
          className={`flex h-8 w-8 items-center justify-center rounded-full text-xs transition-all duration-150 ${
            isCurrentMonth ? "text-foreground font-semibold" : "text-muted-foreground/30 font-normal"
          }`}
        >
          {dayNumber}
        </span>
      )}

      {/* Status Dot / Indicator Container */}
      <div className="h-2 flex items-center justify-center gap-1">
        <ShiftIndicator shifts={shifts} shift={shift} leave={leave} />
      </div>
    </button>
  );
}
