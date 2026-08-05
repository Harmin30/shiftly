"use client";

import { useMemo } from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { PersonalShift, LeaveEntry } from "@/lib/store/types";
import {
  getCalendarGrid,
  findShiftsForDate,
  findLeaveForDate,
  formatDateKey,
  type CalendarDay,
} from "@/features/calendar/utils/calendar-utils";
import { MonthGrid } from "./month-grid";
import { MonthNavigation } from "./month-navigation";
import { MonthSummary } from "./month-summary";
import { CalendarDays, CalendarRange, ChevronLeft, ChevronRight } from "lucide-react";
import { formatDeterministicDateIso } from "@/lib/utils";

export interface AdaptiveCalendarProps {
  currentDate: Date;
  selectedDateString: string;
  isCollapsed: boolean;
  shifts: PersonalShift[];
  leaves: LeaveEntry[];
  onSelectDay: (dateString: string) => void;
  onToggleCollapse: () => void;
  onStepWeek?: (direction: -1 | 1) => void;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  /** Direction of the last week navigation: 1 = forward, -1 = backward */
  weekDirection?: -1 | 1;
  /** Direction of the last month navigation: 1 = forward, -1 = backward */
  monthDirection?: -1 | 1;
}

// Slide distance in pixels for week and month transitions
const WEEK_SLIDE_PX = 80;
const MONTH_SLIDE_PX = 80;

export function AdaptiveCalendar({
  currentDate,
  selectedDateString,
  isCollapsed,
  shifts,
  leaves,
  onSelectDay,
  onToggleCollapse,
  onStepWeek,
  onPrevMonth,
  onNextMonth,
  onToday,
  weekDirection = 1,
  monthDirection = 1,
}: AdaptiveCalendarProps) {
  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const todayIso = formatDeterministicDateIso(new Date());

  const calendarDays = useMemo(
    () => getCalendarGrid(year, month),
    [year, month]
  );

  // Obtain the 7 days for the selected week when collapsed
  const currentWeekDays = useMemo(() => {
    const selectedDateObj = new Date(selectedDateString + "T00:00:00");
    const targetDate = isNaN(selectedDateObj.getTime()) ? new Date() : selectedDateObj;

    const dayOfWeek = targetDate.getDay();
    const distFromMon = (dayOfWeek + 6) % 7;

    const monday = new Date(targetDate);
    monday.setDate(targetDate.getDate() - distFromMon);

    const week: CalendarDay[] = [];
    for (let i = 0; i < 7; i++) {
      const d = new Date(monday);
      d.setDate(monday.getDate() + i);
      const dateString = formatDateKey(d);

      week.push({
        date: d,
        dayNumber: d.getDate(),
        isCurrentMonth: d.getMonth() === month,
        isToday: dateString === todayIso,
        dateString,
      });
    }

    return week;
  }, [selectedDateString, month, todayIso]);

  const monthLabel = new Intl.DateTimeFormat("en-GB", {
    month: "long",
    year: "numeric",
  }).format(currentDate);

  // Precise, Compact Week Date Range Label for Week View (e.g., "31 Aug – 6 Sep")
  const weekRangeLabel = useMemo(() => {
    if (currentWeekDays.length < 7) return monthLabel;
    const start = currentWeekDays[0].date;
    const end = currentWeekDays[6].date;

    const startDay = start.getDate();
    const endDay = end.getDate();

    const startMonth = new Intl.DateTimeFormat("en-US", { month: "short" }).format(start);
    const endMonth = new Intl.DateTimeFormat("en-US", { month: "short" }).format(end);

    if (start.getMonth() === end.getMonth()) {
      return `${startDay} – ${endDay} ${startMonth}`;
    }
    return `${startDay} ${startMonth} – ${endDay} ${endMonth}`;
  }, [currentWeekDays, monthLabel]);

  // Unique key for the current week strip (Monday's ISO date)
  const weekKey = currentWeekDays.length > 0 ? currentWeekDays[0].dateString : "week";

  // Unique key for the current month view
  const monthKey = `${year}-${month}`;

  // Direction-aware slide variants for the week strip
  const weekSlideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? WEEK_SLIDE_PX : -WEEK_SLIDE_PX,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -WEEK_SLIDE_PX : WEEK_SLIDE_PX,
      opacity: 0,
    }),
  };

  // Direction-aware slide variants for the month grid
  const monthSlideVariants = {
    enter: (dir: number) => ({
      x: dir > 0 ? MONTH_SLIDE_PX : -MONTH_SLIDE_PX,
      opacity: 0,
    }),
    center: {
      x: 0,
      opacity: 1,
    },
    exit: (dir: number) => ({
      x: dir > 0 ? -MONTH_SLIDE_PX : MONTH_SLIDE_PX,
      opacity: 0,
    }),
  };

  const activeDirection = isCollapsed ? weekDirection : monthDirection;
  const activeLabel = isCollapsed ? weekRangeLabel : monthLabel;

  return (
    <div className="space-y-3">
      {/* Sleek Control Bar: Full Date Range on Left, Compact Month/Week Switcher on Right */}
      <div className="w-full py-2.5 px-3 rounded-2xl bg-card border border-border/60 shadow-2xs flex items-center justify-between gap-2 select-none">
        {/* Left Side: Icon + Full Date Label (Never Truncates!) */}
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <div className="h-7.5 w-7.5 rounded-xl bg-primary/10 flex items-center justify-center text-primary shrink-0">
            <CalendarDays className="h-4 w-4" />
          </div>
          <div className="text-left min-w-0 flex-1 overflow-hidden relative min-h-[20px]">
            <AnimatePresence mode="popLayout" custom={activeDirection}>
              <motion.h4
                key={activeLabel}
                custom={activeDirection}
                initial={{ opacity: 0, x: activeDirection > 0 ? 30 : -30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: activeDirection > 0 ? -30 : 30 }}
                transition={{
                  x: { type: "tween", duration: 0.2, ease: [0.25, 0.1, 0.25, 1] },
                  opacity: { duration: 0.15 },
                }}
                className="text-xs sm:text-sm font-black text-foreground tracking-tight leading-tight truncate"
              >
                {activeLabel}
              </motion.h4>
            </AnimatePresence>
          </div>
        </div>

        {/* Right Side: Ultra-Compact Icon-Driven Segmented Switcher (Month vs Week) */}
        <div className="flex items-center p-0.5 rounded-xl bg-muted/60 border border-border/40 text-[11px] font-extrabold gap-0.5 shrink-0">
          <button
            type="button"
            onClick={() => isCollapsed && onToggleCollapse()}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
              !isCollapsed
                ? "bg-primary text-primary-foreground font-black shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarDays className="h-3 w-3" />
            <span>Month</span>
          </button>

          <button
            type="button"
            onClick={() => !isCollapsed && onToggleCollapse()}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg transition-all cursor-pointer ${
              isCollapsed
                ? "bg-primary text-primary-foreground font-black shadow-2xs"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <CalendarRange className="h-3 w-3" />
            <span>Week</span>
          </button>
        </div>
      </div>

      {/* Animated Transition Container */}
      <AnimatePresence initial={false} mode="wait">
        {!isCollapsed ? (
          /* EXPANDED STATE: Full Month Navigation, Summary & 7-Column Grid */
          <motion.div
            key="expanded-month-grid"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            className="space-y-3 overflow-hidden"
          >
            <div className="overflow-hidden relative">
              <AnimatePresence initial={false} mode="popLayout" custom={monthDirection}>
                <motion.div
                  key={monthKey}
                  custom={monthDirection}
                  variants={monthSlideVariants}
                  initial="enter"
                  animate="center"
                  exit="exit"
                  transition={{
                    x: { type: "tween", duration: 0.2, ease: [0.25, 0.1, 0.25, 1] },
                    opacity: { duration: 0.15 },
                  }}
                  className="space-y-3"
                >
                  <MonthNavigation
                    currentDate={currentDate}
                    onPrevMonth={onPrevMonth}
                    onNextMonth={onNextMonth}
                    onToday={onToday}
                    monthDirection={monthDirection}
                  />

                  <MonthSummary
                    year={year}
                    month={month}
                    shifts={shifts}
                    leaves={leaves}
                  />

                  <MonthGrid
                    days={calendarDays}
                    shifts={shifts}
                    leaves={leaves}
                    selectedDateString={selectedDateString}
                    onSelectDay={(day) => {
                      onSelectDay(day.dateString);
                      onToggleCollapse(); // Collapse into Week View on day tap
                    }}
                  />
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        ) : (
          /* COLLAPSED STATE: Mobile Touch Swipeable Pinned 7-Day Week Strip */
          <motion.div
            key="collapsed-week-strip"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: "easeInOut" }}
            onPanEnd={(_, info) => {
              if (info.offset.x < -50 && onStepWeek) {
                onStepWeek(1); // Swipe left → Jump to Next Week (+7 days)
              } else if (info.offset.x > 50 && onStepWeek) {
                onStepWeek(-1); // Swipe right → Jump to Prev Week (-7 days)
              }
            }}
            className="overflow-hidden sticky top-14 z-20 bg-background/95 backdrop-blur-md py-1.5 border-b border-border/40 touch-pan-y"
          >
            <div className="flex items-center gap-1 px-1">
              {/* Prev Week Side Chevron Button */}
              <button
                type="button"
                onClick={() => onStepWeek?.(-1)}
                className="h-12 w-6 flex items-center justify-center rounded-2xl bg-card border border-border/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                aria-label="Previous Week"
                title="Previous Week"
              >
                <ChevronLeft className="h-4 w-4 text-primary" />
              </button>

              {/* Direction-Aware Animated 7-Day Grid */}
              <div className="flex-1 overflow-hidden relative">
                <AnimatePresence initial={false} mode="popLayout" custom={weekDirection}>
                  <motion.div
                    key={weekKey}
                    custom={weekDirection}
                    variants={weekSlideVariants}
                    initial="enter"
                    animate="center"
                    exit="exit"
                    transition={{
                      x: { type: "tween", duration: 0.2, ease: [0.25, 0.1, 0.25, 1] },
                      opacity: { duration: 0.15 },
                    }}
                    className="grid grid-cols-7 gap-1 text-center"
                  >
                    {currentWeekDays.map((day) => {
                      const dayShifts = findShiftsForDate(shifts, day.dateString);
                      const dayLeave = findLeaveForDate(leaves, day.dateString);
                      const isSelected = day.dateString === selectedDateString;
                      const weekdayShort = new Intl.DateTimeFormat("en-US", { weekday: "short" }).format(day.date);

                      return (
                        <button
                          key={day.dateString}
                          type="button"
                          onClick={() => onSelectDay(day.dateString)}
                          className={`relative py-2 px-1 rounded-2xl flex flex-col items-center justify-between min-h-[58px] transition-colors cursor-pointer border ${
                            isSelected
                              ? "text-primary-foreground font-extrabold border-transparent"
                              : day.isToday
                              ? "bg-primary/10 border-primary/40 text-primary font-bold"
                              : "bg-card text-foreground border-border/40 hover:bg-muted/60"
                          }`}
                        >
                          {/* Shared layout highlight pill for selected day */}
                          {isSelected && (
                            <motion.div
                              layoutId="week-day-selected"
                              className="absolute inset-0 rounded-2xl bg-primary shadow-sm"
                              transition={{ type: "spring", stiffness: 500, damping: 35 }}
                            />
                          )}

                          <span className={`relative z-10 text-[10px] font-mono font-bold uppercase ${isSelected ? "text-primary-foreground/90" : "text-muted-foreground"}`}>
                            {weekdayShort}
                          </span>

                          <span className="relative z-10 text-sm font-black font-mono my-0.5">
                            {day.dayNumber}
                          </span>

                          {/* Shift Indicators */}
                          <div className="relative z-10 flex items-center justify-center gap-0.5 h-1.5">
                            {dayLeave ? (
                              <span className={`h-1.5 w-1.5 rounded-full ${isSelected ? "bg-purple-200" : "bg-purple-500"}`} />
                            ) : dayShifts.length > 0 ? (
                              dayShifts.slice(0, 3).map((s, idx) => (
                                <span
                                  key={idx}
                                  className={`h-1.5 w-1.5 rounded-full ${
                                    isSelected
                                      ? "bg-primary-foreground"
                                      : s.status === "active" || s.status === "on_break"
                                      ? "bg-emerald-500"
                                      : s.status === "completed"
                                      ? "bg-emerald-600"
                                      : "bg-blue-500"
                                  }`}
                                />
                              ))
                            ) : null}
                          </div>
                        </button>
                      );
                    })}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Next Week Side Chevron Button */}
              <button
                type="button"
                onClick={() => onStepWeek?.(1)}
                className="h-12 w-6 flex items-center justify-center rounded-2xl bg-card border border-border/40 hover:bg-muted text-muted-foreground hover:text-foreground transition-colors shrink-0 cursor-pointer"
                aria-label="Next Week"
                title="Next Week"
              >
                <ChevronRight className="h-4 w-4 text-primary" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

