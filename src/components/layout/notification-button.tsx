"use client";

import type { HTMLAttributes } from "react";
import { Bell, Inbox } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Text } from "@/components/typography/text";
import { cn } from "@/lib/utils";

export interface NotificationButtonProps extends HTMLAttributes<HTMLDivElement> {
  hasUnread?: boolean;
}

export function NotificationButton({
  hasUnread = true,
  className,
  ...props
}: NotificationButtonProps) {
  return (
    <div className={cn("relative", className)} {...props}>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button
            variant="ghost"
            size="icon"
            className="relative h-9 w-9 rounded-md"
            aria-label="Notifications"
          >
            <Bell className="h-4 w-4 text-foreground/80" />
            {hasUnread && (
              <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-primary ring-2 ring-background" />
            )}
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-80 p-2">
          <DropdownMenuLabel className="flex items-center justify-between">
            <span>Notifications</span>
            <span className="text-[10px] font-normal text-muted-foreground">0 unread</span>
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted mb-2 text-muted-foreground">
              <Inbox className="h-5 w-5" />
            </div>
            <Text variant="small" className="font-semibold">No notifications yet</Text>
            <Text variant="caption" muted className="max-w-[200px] mt-0.5">
              Shift updates, leave requests, and system alerts will appear here.
            </Text>
          </div>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}
