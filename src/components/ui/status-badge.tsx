import type { HTMLAttributes } from "react";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export type SystemStatus =
  | "active"
  | "inactive"
  | "pending"
  | "approved"
  | "rejected"
  | "draft"
  | "archived"
  | "scheduled"
  | "completed"
  | string;

export interface StatusBadgeProps extends HTMLAttributes<HTMLDivElement> {
  status: SystemStatus;
  label?: string;
  dot?: boolean;
}

export function StatusBadge({
  status,
  label,
  dot = true,
  className,
  ...props
}: StatusBadgeProps) {
  const normalized = status.toLowerCase();

  let variant: BadgeProps["variant"] = "outline";
  let dotColor = "bg-muted-foreground";

  if (["active", "approved", "completed", "success"].includes(normalized)) {
    variant = "success";
    dotColor = "bg-emerald-400";
  } else if (["pending", "warning", "scheduled"].includes(normalized)) {
    variant = "warning";
    dotColor = "bg-amber-400";
  } else if (["inactive", "rejected", "danger", "error"].includes(normalized)) {
    variant = "destructive";
    dotColor = "bg-rose-400";
  } else if (["secondary", "draft", "archived"].includes(normalized)) {
    variant = "secondary";
    dotColor = "bg-slate-400";
  }

  const displayText = label || status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <Badge
      variant={variant}
      className={cn("inline-flex items-center gap-1.5 capitalize font-medium", className)}
      {...props}
    >
      {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotColor)} />}
      <span>{displayText}</span>
    </Badge>
  );
}
