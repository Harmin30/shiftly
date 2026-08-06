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
          "pointer-events-auto flex items-center justify-around w-full max-w-sm h-[52px] px-2 rounded-full border border-border/40 dark:border-white/10 bg-background/80 backdrop-blur-xl shadow-[0_8px_20px_-4px_rgba(0,0,0,0.08),0_2px_6px_-1px_rgba(0,0,0,0.04)] dark:shadow-[0_8px_20px_-4px_rgba(0,0,0,0.4),0_2px_6px_-1px_rgba(0,0,0,0.2)]",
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
              className="flex flex-1 flex-col items-center justify-center gap-[3px] py-1 text-center cursor-pointer select-none transition-all duration-200 ease-out active:scale-95"
            >
              {/* Icon only — no background, no shape */}
              <Icon
                className={cn(
                  "transition-all duration-200",
                  isActive
                    ? "h-[22px] w-[22px] text-primary stroke-[2.3] scale-105"
                    : "h-[19px] w-[19px] text-foreground/25 stroke-[1.7]"
                )}
              />

              {/* Label */}
              <span
                className={cn(
                  "text-[10px] leading-none tracking-tight transition-all duration-200",
                  isActive
                    ? "text-primary font-semibold"
                    : "text-foreground/25 font-medium"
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
