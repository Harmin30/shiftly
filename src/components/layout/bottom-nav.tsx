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
      className="fixed bottom-0 left-0 right-0 z-40 flex justify-center px-4 pb-3 pt-1 pointer-events-none md:hidden"
      style={{
        paddingBottom: "calc(0.75rem + var(--sab))",
      }}
    >
      <nav
        className={cn(
          "pointer-events-auto flex items-center justify-around w-full max-w-md h-16 px-1.5 rounded-[22px] border border-border/60 bg-background/90 backdrop-blur-md shadow-lg shadow-black/10 dark:shadow-black/40 transition-all duration-200",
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
              className={cn(
                "relative flex flex-1 flex-col items-center justify-center gap-1 py-1.5 px-1 rounded-[16px] text-center cursor-pointer select-none transition-all duration-200 ease-out active:scale-95",
                isActive
                  ? "text-primary font-bold"
                  : "text-muted-foreground hover:text-foreground font-medium"
              )}
            >
              {isActive && (
                <div className="absolute inset-x-1 inset-y-1 bg-primary/10 dark:bg-primary/20 rounded-[14px] -z-10 animate-in fade-in-0 zoom-in-95 duration-200" />
              )}
              <Icon
                className={cn(
                  "h-[22px] w-[22px] transition-all duration-200",
                  isActive ? "text-primary stroke-[2.5] scale-105" : "text-muted-foreground"
                )}
              />
              <span
                className={cn(
                  "text-[10px] leading-none tracking-tight transition-all duration-200",
                  isActive ? "text-primary font-extrabold" : "text-muted-foreground"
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
