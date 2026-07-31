import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const textVariants = cva("text-foreground leading-relaxed", {
  variants: {
    variant: {
      body: "text-sm sm:text-base",
      small: "text-xs sm:text-sm font-medium",
      caption: "text-[11px] sm:text-xs",
    },
    muted: {
      true: "text-muted-foreground",
      false: "",
    },
  },
  defaultVariants: {
    variant: "body",
    muted: false,
  },
});

export interface TextProps
  extends HTMLAttributes<HTMLElement>,
    VariantProps<typeof textVariants> {
  as?: "p" | "span" | "div" | "label";
}

export function Text({
  className,
  variant = "body",
  muted = false,
  as: Component = "p",
  ...props
}: TextProps) {
  return (
    <Component
      className={cn(textVariants({ variant, muted }), className)}
      {...props}
    />
  );
}
