"use client";

import type { HTMLAttributes } from "react";
import { Clock } from "lucide-react";
import { useAppShell } from "./app-shell-provider";
import { GlobalSearch } from "./global-search";
import { UserAvatarMenu } from "./user-avatar-menu";
import { SyncStatusBadge } from "@/components/pwa/sync-status-badge";
import { cn } from "@/lib/utils";

export type HeaderProps = HTMLAttributes<HTMLElement>;

export function Header({ className, ...props }: HeaderProps) {
  const { isCollapsed } = useAppShell();

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex w-full items-center justify-between border-b border-border/40 bg-background/95 backdrop-blur px-4 sm:px-6 transition-all duration-300",
        isCollapsed ? "md:pl-[72px]" : "md:pl-[280px]",
        className
      )}
      style={{
        height: "calc(4rem + var(--sat))",
        paddingTop: "var(--sat)",
      }}
      {...props}
    >
      {/* Left Toolbar / Mobile Brand */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
          <Clock className="h-4.5 w-4.5" />
        </div>
        <div className="flex items-baseline gap-1.5">
          <span className="font-extrabold text-lg tracking-tight text-foreground">
            Shiftly
          </span>
          <span className="text-[10px] font-bold font-mono text-muted-foreground uppercase tracking-wider">
            v2.0
          </span>
        </div>
      </div>

      {/* Center Search (Desktop) */}
      <div className="hidden sm:flex flex-1 max-w-md mx-6">
        <GlobalSearch placeholder="Search shifts, hospitals, notes..." />
      </div>

      {/* Right Tools (Sync status badge + user avatar) */}
      <div className="flex items-center gap-3">
        <SyncStatusBadge />
        <UserAvatarMenu />
      </div>
    </header>
  );
}
