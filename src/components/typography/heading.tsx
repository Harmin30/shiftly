import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const headingVariants = cva("font-bold tracking-tight text-foreground", {
  variants: {
    variant: {
      display: "text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight",
      h1: "text-3xl sm:text-4xl font-bold tracking-tight",
      h2: "text-2xl sm:text-3xl font-semibold tracking-tight",
      h3: "text-xl sm:text-2xl font-semibold tracking-tight",
      h4: "text-lg font-medium tracking-tight",
    },
  },
  defaultVariants: {
    variant: "h1",
  },
});

export interface HeadingProps
  extends HTMLAttributes<HTMLHeadingElement>,
    VariantProps<typeof headingVariants> {
  as?: "h1" | "h2" | "h3" | "h4" | "h5" | "h6" | "div" | "span";
}

export function Heading({
  className,
  variant = "h1",
  as,
  ...props
}: HeadingProps) {
  const Component = as || (variant === "display" ? "h1" : variant || "h1");
  return (
    <Component
      className={cn(headingVariants({ variant }), className)}
      {...props}
    />
  );
}
