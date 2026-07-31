import type { HTMLAttributes } from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const stackVariants = cva("flex", {
  variants: {
    direction: {
      row: "flex-row items-center",
      column: "flex-col justify-start",
    },
    gap: {
      none: "gap-0",
      xs: "gap-1",
      sm: "gap-2",
      md: "gap-4",
      lg: "gap-6",
      xl: "gap-8",
    },
    align: {
      start: "items-start",
      center: "items-center",
      end: "items-end",
      stretch: "items-stretch",
    },
    justify: {
      start: "justify-start",
      center: "justify-center",
      end: "justify-end",
      between: "justify-between",
    },
  },
  defaultVariants: {
    direction: "column",
    gap: "md",
  },
});

export interface StackProps
  extends HTMLAttributes<HTMLElement>,
    VariantProps<typeof stackVariants> {
  as?: "div" | "section" | "ul" | "nav";
}

export function Stack({
  className,
  direction,
  gap,
  align,
  justify,
  as: Component = "div",
  ...props
}: StackProps) {
  return (
    <Component
      className={cn(
        stackVariants({ direction, gap, align, justify }),
        className
      )}
      {...props}
    />
  );
}

export function HStack(props: Omit<StackProps, "direction">) {
  return <Stack direction="row" {...props} />;
}

export function VStack(props: Omit<StackProps, "direction">) {
  return <Stack direction="column" {...props} />;
}
