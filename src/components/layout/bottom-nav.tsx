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
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-center px-4 pb-2 pt-1 pointer-events-none md:hidden"
      style={{
        paddingBottom: "calc(0.5rem + var(--sab))",
      }}
    >
      <nav
        className={cn(
          "pointer-events-auto flex items-center justify-around w-full max-w-md h-14 px-2 rounded-full border border-border/40 bg-background/90 backdrop-blur-xl shadow-md shadow-black/5 dark:shadow-black/25 transition-all duration-200",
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
              className="flex flex-1 flex-col items-center justify-center py-1 text-center cursor-pointer select-none transition-all duration-200 ease-out active:scale-95"
            >
              <div
                className={cn(
                  "flex h-8 w-8 items-center justify-center rounded-full transition-all duration-200",
                  isActive
                    ? "bg-primary/10 dark:bg-primary/20 text-primary scale-105"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Icon
                  className={cn(
                    "h-5 w-5 transition-all duration-200",
                    isActive ? "text-primary stroke-[2.2]" : "text-muted-foreground"
                  )}
                />
              </div>
              <span
                className={cn(
                  "text-[10px] leading-none tracking-tight transition-colors duration-200 mt-0.5",
                  isActive ? "text-primary font-semibold" : "text-muted-foreground font-medium"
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
