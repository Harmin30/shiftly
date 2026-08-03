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
        "fixed bottom-0 left-0 right-0 z-40 flex min-h-[4rem] w-full items-center justify-around border-t border-border/60 bg-background/95 backdrop-blur px-2 md:hidden",
        className
      )}
      style={{
        paddingBottom: "var(--sab)",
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
            className={cn(
              "flex flex-1 flex-col items-center justify-center gap-1 py-1 text-center transition-colors cursor-pointer select-none",
              isActive
                ? "text-primary font-bold"
                : "text-muted-foreground hover:text-foreground font-medium"
            )}
          >
            <Icon className={cn("h-5 w-5 transition-transform", isActive && "scale-110 text-primary")} />
            <span className="text-[11px] leading-none tracking-tight">{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );
}
