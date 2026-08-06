"use client";

import type { HTMLAttributes } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { navigationConfig } from "@/config/navigation";
import { cn } from "@/lib/utils";

export type BottomNavProps = HTMLAttributes<HTMLElement>;

export function BottomNav({ className, ...props }: BottomNavProps) {
  const pathname = usePathname();
  const mainItems = navigationConfig[0]?.items || [];

  return (
    <div
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-center px-4 pointer-events-none md:hidden"
      style={{
        paddingBottom: "calc(0.85rem + var(--sab))",
      }}
    >
      <nav
        className={cn(
          "pointer-events-auto flex items-center justify-around w-full max-w-sm h-[52px] px-1.5 rounded-full border border-border/40 dark:border-white/10 bg-background/80 backdrop-blur-xl shadow-[0_8px_20px_-4px_rgba(0,0,0,0.08),0_2px_6px_-1px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_20px_-4px_rgba(0,0,0,0.4),0_2px_6px_-1px_rgba(0,0,0,0.2)] transition-all duration-200",
          className
        )}
        {...props}
      >
        {mainItems.map((item) => {
          const Icon = item.icon;
          const isActive =
            pathname === item.href ||
            (item.href === "/home" && pathname === "/") ||
            (item.href === "/profile" && pathname === "/settings");

          return (
            <Link
              key={item.id}
              href={item.href}
              className="flex flex-1 flex-col items-center justify-center py-0.5 text-center cursor-pointer select-none transition-all duration-200 ease-out active:scale-95"
            >
              <div
                className={cn(
                  "flex h-[30px] w-[30px] items-center justify-center rounded-full transition-all duration-200",
                  isActive
                    ? "bg-gradient-to-b from-primary/20 via-primary/12 to-primary/5 dark:from-primary/30 dark:via-primary/20 dark:to-primary/10 ring-1 ring-primary/25 shadow-xs shadow-primary/15 text-primary scale-105"
                    : "bg-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "transition-all duration-200",
                    isActive
                      ? "h-[22px] w-[22px] text-primary stroke-[2.2]"
                      : "h-5 w-5 text-muted-foreground/80"
                  )}
                />
              </div>
              <span
                className={cn(
                  "text-[10px] leading-none tracking-tight transition-colors duration-200 mt-0.5",
                  isActive ? "text-primary font-semibold" : "text-muted-foreground/75 font-medium"
                )}
              >
                {item.label}
              </span>
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
