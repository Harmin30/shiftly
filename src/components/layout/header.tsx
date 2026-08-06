"use client";

import type { HTMLAttributes } from "react";
import { Clock } from "lucide-react";
import { useAppShell } from "./app-shell-provider";
import { UserAvatarMenu } from "./user-avatar-menu";
import { NotificationButton } from "./notification-button";
import { SyncStatusBadge } from "@/components/pwa/sync-status-badge";
import { cn } from "@/lib/utils";

export type HeaderProps = HTMLAttributes<HTMLElement>;

export function Header({ className, ...props }: HeaderProps) {
  const { isCollapsed } = useAppShell();

  return (
    <header
      className={cn(
        "sticky top-0 z-20 flex w-full items-center justify-between border-b border-border/50 bg-background/80 backdrop-blur-md px-4 sm:px-6 transition-all duration-300 shadow-xs",
        isCollapsed ? "md:pl-[72px]" : "md:pl-[280px]",
        className
      )}
      style={{
        height: "calc(3.75rem + var(--sat))",
        paddingTop: "var(--sat)",
      }}
      {...props}
    >
      {/* Left Toolbar / Mobile Brand */}
      <div className="flex items-center gap-2.5">
        <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm shadow-primary/25">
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

      {/* Right Tools (Sync status badge + Notifications + User avatar) */}
      <div className="flex items-center gap-2 sm:gap-3">
        <SyncStatusBadge />
        <NotificationButton hasUnread={false} />
        <UserAvatarMenu />
      </div>
    </header>
  );
}
