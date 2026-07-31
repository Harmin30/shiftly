"use client";

import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { StatusBadge, type StatusBadgeProps } from "./status-badge";

export interface HomeHeaderProps {
  status: StatusBadgeProps["status"];
  statusText?: string;
  doctorName?: string;
}

export function formatDoctorTitle(name?: string): string {
  if (!name) return "";
  const trimmed = name.trim();
  if (/^dr\.?\s*/i.test(trimmed)) {
    return trimmed;
  }
  return `Dr. ${trimmed}`;
}

export function HomeHeader({ status, doctorName }: HomeHeaderProps) {
  const now = new Date();

  const dayName = new Intl.DateTimeFormat("en-US", { weekday: "long" }).format(now);
  const dateFormatted = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long" }).format(now);
  const formattedDoctorName = formatDoctorTitle(doctorName);

  return (
    <header className="space-y-1 px-1 pb-2">
      <div className="flex items-center justify-between">
        <Heading variant="h1" className="text-3xl font-black tracking-tight text-foreground">
          Today
        </Heading>
        <StatusBadge status={status} />
      </div>
      <Text variant="small" muted suppressHydrationWarning className="text-sm font-semibold text-muted-foreground block">
        {dayName}, {dateFormatted}
      </Text>
      {formattedDoctorName && (
        <span className="text-xs font-bold text-primary block pt-0.5">
          {formattedDoctorName}
        </span>
      )}
    </header>
  );
}
