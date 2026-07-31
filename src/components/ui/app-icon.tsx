import type { HTMLAttributes } from "react";
import type { LucideIcon } from "lucide-react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const appIconVariants = cva("shrink-0 transition-colors", {
  variants: {
    size: {
      xs: "h-3.5 w-3.5",
      sm: "h-4 w-4",
      md: "h-5 w-5",
      lg: "h-6 w-6",
      xl: "h-8 w-8",
    },
    variant: {
      default: "text-foreground",
      primary: "text-primary",
      success: "text-success",
      warning: "text-warning",
      danger: "text-danger",
      muted: "text-muted-foreground",
    },
  },
  defaultVariants: {
    size: "md",
    variant: "default",
  },
});

export interface AppIconProps
  extends HTMLAttributes<SVGSVGElement>,
    VariantProps<typeof appIconVariants> {
  icon: LucideIcon;
  strokeWidth?: number;
}

export function AppIcon({
  icon: Icon,
  size,
  variant,
  strokeWidth = 2,
  className,
  ...props
}: AppIconProps) {
  return (
    <Icon
      strokeWidth={strokeWidth}
      className={cn(appIconVariants({ size, variant }), className)}
      {...props}
    />
  );
}
