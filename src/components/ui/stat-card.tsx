import type { HTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Text } from "@/components/typography/text";
import { cn } from "@/lib/utils";

export interface StatCardTrend {
  value: string;
  type: "positive" | "negative" | "neutral";
  label?: string;
}

export interface StatCardProps extends HTMLAttributes<HTMLDivElement> {
  title: string;
  value: string | number;
  trend?: StatCardTrend;
  icon?: LucideIcon;
  description?: string;
}

export function StatCard({
  title,
  value,
  trend,
  icon: Icon,
  description,
  className,
  ...props
}: StatCardProps) {
  return (
    <Card className={cn("relative overflow-hidden", className)} {...props}>
      <CardContent className="p-5">
        <div className="flex items-center justify-between gap-2">
          <Text variant="small" muted className="font-semibold uppercase tracking-wider text-[11px]">
            {title}
          </Text>
          {Icon && (
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground shadow-2xs">
              <Icon className="h-4.5 w-4.5" />
            </div>
          )}
        </div>

        <div className="mt-3 flex items-baseline justify-between gap-2">
          <span className="text-2xl sm:text-3xl font-extrabold tracking-tight text-foreground">
            {value}
          </span>

          {trend && (
            <div
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold",
                trend.type === "positive" && "bg-success/10 text-success",
                trend.type === "negative" && "bg-danger/10 text-danger",
                trend.type === "neutral" && "bg-muted text-muted-foreground"
              )}
            >
              {trend.type === "positive" && <TrendingUp className="h-3 w-3" />}
              {trend.type === "negative" && <TrendingDown className="h-3 w-3" />}
              {trend.type === "neutral" && <Minus className="h-3 w-3" />}
              <span>{trend.value}</span>
            </div>
          )}
        </div>

        {(description || (trend && trend.label)) && (
          <Text variant="caption" muted className="mt-2 text-[11px]">
            {description || trend?.label}
          </Text>
        )}
      </CardContent>
    </Card>
  );
}
