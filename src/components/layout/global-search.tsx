"use client";

import type { HTMLAttributes } from "react";
import { Search } from "lucide-react";
import { useAppShell } from "./app-shell-provider";
import { cn } from "@/lib/utils";

export interface GlobalSearchProps extends HTMLAttributes<HTMLButtonElement> {
  placeholder?: string;
  shortcut?: string;
}

export function GlobalSearch({
  placeholder = "Search employees, shifts, reports...",
  shortcut = "⌘K",
  className,
  ...props
}: GlobalSearchProps) {
  const { toggleSearch } = useAppShell();

  return (
    <button
      type="button"
      onClick={toggleSearch}
      className={cn(
        "flex h-9 w-full max-w-sm items-center justify-between rounded-md border border-input/60 bg-muted/40 px-3 text-xs text-muted-foreground shadow-2xs transition-colors hover:bg-muted/70 hover:border-input focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer",
        className
      )}
      {...props}
    >
      <div className="flex items-center gap-2">
        <Search className="h-3.5 w-3.5 text-muted-foreground" />
        <span>{placeholder}</span>
      </div>
      {shortcut && (
        <kbd className="hidden sm:inline-flex h-5 select-none items-center gap-1 rounded border border-border bg-background px-1.5 font-mono text-[10px] font-medium text-muted-foreground shadow-2xs">
          {shortcut}
        </kbd>
      )}
    </button>
  );
}
