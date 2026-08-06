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
    <nav
      className={cn(
        "fixed bottom-0 left-0 right-0 z-40 flex w-full items-center justify-around border-t border-border/50 bg-background/95 backdrop-blur-md px-2 md:hidden",
        className
      )}
      style={{
        paddingTop: "0.4rem",
        paddingBottom: "calc(0.4rem + var(--sab))",
      }}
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
            className="flex flex-1 flex-col items-center justify-center gap-[3px] py-0.5 text-center cursor-pointer select-none transition-all duration-200 ease-out active:scale-95"
          >
            {/* Icon only — no background, no shape */}
            <Icon
              className={cn(
                "transition-all duration-200",
                isActive
                  ? "h-[22px] w-[22px] text-primary stroke-[2.3] scale-105"
                  : "h-[19px] w-[19px] text-muted-foreground stroke-[1.7]"
              )}
            />

            {/* Label */}
            <span
              className={cn(
                "text-[10px] leading-none tracking-tight transition-all duration-200",
                isActive
                  ? "text-primary font-semibold"
                  : "text-muted-foreground font-medium"
              )}
            >
              {item.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}
