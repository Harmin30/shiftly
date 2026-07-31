import type { HTMLAttributes, ReactNode } from "react";
import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { cn } from "@/lib/utils";

export interface SectionProps extends HTMLAttributes<HTMLElement> {
  title?: string;
  description?: string;
  action?: ReactNode;
}

export function Section({
  className,
  title,
  description,
  action,
  children,
  ...props
}: SectionProps) {
  return (
    <section className={cn("py-8 sm:py-12 border-b border-border/40 last:border-0", className)} {...props}>
      {(title || description || action) && (
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
          <div>
            {title && <Heading variant="h3">{title}</Heading>}
            {description && (
              <Text variant="small" muted className="mt-1">
                {description}
              </Text>
            )}
          </div>
          {action && <div>{action}</div>}
        </div>
      )}
      {children}
    </section>
  );
}
