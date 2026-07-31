import type { HTMLAttributes } from "react";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export type FooterProps = HTMLAttributes<HTMLElement>;

export function Footer({ className, ...props }: FooterProps) {
  return (
    <footer
      className={cn(
        "w-full border-t border-border/40 bg-background/50 py-4 px-4 sm:px-6 text-xs text-muted-foreground",
        className
      )}
      {...props}
    >
      <div className="flex flex-col sm:flex-row items-center justify-between gap-2">
        <p className="font-medium">
          {siteConfig.name} Workforce OS <span className="font-mono text-[10px] text-muted-foreground/80">v1.0.0</span>
        </p>
        <p>© {new Date().getFullYear()} {siteConfig.name}. All rights reserved.</p>
      </div>
    </footer>
  );
}
