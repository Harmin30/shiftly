import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export interface ContentAreaProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

export function ContentArea({ children, className, ...props }: ContentAreaProps) {
  return (
    <div className={cn("space-y-6 w-full", className)} {...props}>
      {children}
    </div>
  );
}
