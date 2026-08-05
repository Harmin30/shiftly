import { motion, AnimatePresence } from "framer-motion";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

export interface MonthNavigationProps {
  currentDate: Date;
  onPrevMonth: () => void;
  onNextMonth: () => void;
  onToday: () => void;
  monthDirection?: -1 | 1;
}

export function MonthNavigation({
  currentDate,
  onPrevMonth,
  onNextMonth,
  onToday,
  monthDirection = 1,
}: MonthNavigationProps) {
  const monthYearLabel = new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
  }).format(currentDate);

  const isCurrentMonthThisYear = () => {
    const today = new Date();
    return (
      today.getMonth() === currentDate.getMonth() &&
      today.getFullYear() === currentDate.getFullYear()
    );
  };

  return (
    <div className="flex items-center justify-between px-1 py-1">
      {/* Month & Year Title */}
      <div className="flex items-center gap-2 overflow-hidden relative min-h-[32px]">
        <AnimatePresence mode="popLayout" custom={monthDirection}>
          <motion.h2
            key={monthYearLabel}
            custom={monthDirection}
            initial={{ opacity: 0, x: monthDirection > 0 ? 40 : -40 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: monthDirection > 0 ? -40 : 40 }}
            transition={{
              x: { type: "tween", duration: 0.2, ease: [0.25, 0.1, 0.25, 1] },
              opacity: { duration: 0.15 },
            }}
            className="text-xl font-black tracking-tight text-foreground"
          >
            {monthYearLabel}
          </motion.h2>
        </AnimatePresence>
        {!isCurrentMonthThisYear() && (
          <Button
            variant="ghost"
            size="sm"
            onClick={onToday}
            className="h-7 text-[11px] font-bold px-2 rounded-full bg-primary/10 text-primary hover:bg-primary/20 cursor-pointer shrink-0"
          >
            Today
          </Button>
        )}
      </div>

      {/* Prev / Next Controls */}
      <div className="flex items-center gap-1">
        <Button
          variant="outline"
          size="icon"
          onClick={onPrevMonth}
          aria-label="Previous Month"
          className="h-9 w-9 rounded-xl border-border/60 hover:bg-muted text-foreground cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Button
          variant="outline"
          size="icon"
          onClick={onNextMonth}
          aria-label="Next Month"
          className="h-9 w-9 rounded-xl border-border/60 hover:bg-muted text-foreground cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </div>
  );
}
