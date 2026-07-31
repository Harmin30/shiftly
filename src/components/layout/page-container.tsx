import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface PageContainerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  maxWidth?: "sm" | "md" | "lg" | "xl" | "2xl" | "full";
}

export function PageContainer({
  children,
  maxWidth = "xl",
  className,
  ...props
}: PageContainerProps) {
  const maxWidthClass = {
    sm: "max-w-3xl",
    md: "max-w-5xl",
    lg: "max-w-6xl",
    xl: "max-w-7xl",
    "2xl": "max-w-(--breakpoint-2xl)",
    full: "max-w-full",
  }[maxWidth];

  return (
    <div
      className={cn("w-full mx-auto px-3 sm:px-6 lg:px-8 py-3 sm:py-5 space-y-4", maxWidthClass, className)}
      {...props}
    >
      {children}
    </div>
  );
}
