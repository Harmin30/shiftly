import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const containerVariants = cva("w-full mx-auto px-4 sm:px-6 lg:px-8", {
  variants: {
    maxWidth: {
      sm: "max-w-3xl",
      md: "max-w-5xl",
      lg: "max-w-6xl",
      xl: "max-w-7xl",
      "2xl": "max-w-(--breakpoint-2xl)",
      full: "max-w-full",
    },
    padding: {
      true: "",
      false: "px-0 sm:px-0 lg:px-0",
    },
  },
  defaultVariants: {
    maxWidth: "lg",
    padding: true,
  },
});

export interface ContainerProps
  extends HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof containerVariants> {
  as?: "div" | "main" | "section" | "article";
}

export function Container({
  className,
  maxWidth,
  padding,
  as: Component = "div",
  ...props
}: ContainerProps) {
  return (
    <Component
      className={cn(containerVariants({ maxWidth, padding }), className)}
      {...props}
    />
  );
}
