"use client";

import type { HTMLAttributes } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Clock, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { useAppShell } from "./app-shell-provider";
import { navigationConfig, type NavItem } from "@/config/navigation";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { siteConfig } from "@/config/site";
import { cn } from "@/lib/utils";

export type SidebarProps = HTMLAttributes<HTMLElement>;

export function Sidebar({ className, ...props }: SidebarProps) {
  const pathname = usePathname();
  const { isCollapsed, toggleCollapse, isMobileOpen, toggleMobile } = useAppShell();

  const renderNavItem = (item: NavItem) => {
    const Icon = item.icon;
    const isActive =
      pathname === item.href ||
      (item.href === "/home" && pathname === "/") ||
      (item.href === "/profile" && pathname === "/settings");

    const linkContent = (
      <Link
        href={item.href}
        onClick={() => {
          if (isMobileOpen) toggleMobile();
        }}
        className={cn(
          "group relative flex w-full items-center gap-3 rounded-lg px-3 py-2 text-xs font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring cursor-pointer select-none",
          isActive
            ? "bg-primary text-primary-foreground font-semibold shadow-xs"
            : "text-muted-foreground hover:bg-accent hover:text-foreground",
          isCollapsed && "justify-center px-2"
        )}
      >
        <Icon className={cn("h-4 w-4 shrink-0 transition-transform group-hover:scale-110", isActive ? "text-primary-foreground" : "text-muted-foreground group-hover:text-foreground")} />
        
        {!isCollapsed && (
          <span className="truncate flex-1 text-left">{item.label}</span>
        )}

        {!isCollapsed && item.badge && (
          <Badge
            variant={isActive ? "secondary" : "outline"}
            className={cn("ml-auto text-[10px] px-1.5 py-0 h-4 font-mono", isActive && "bg-primary-foreground/20 text-primary-foreground border-transparent")}
          >
            {item.badge}
          </Badge>
        )}
      </Link>
    );

    if (isCollapsed) {
      return (
        <Tooltip key={item.id} delayDuration={100}>
          <TooltipTrigger asChild>{linkContent}</TooltipTrigger>
          <TooltipContent side="right" className="flex items-center gap-2">
            <span>{item.label}</span>
            {item.badge && <Badge variant="secondary" className="text-[10px] px-1 py-0">{item.badge}</Badge>}
          </TooltipContent>
        </Tooltip>
      );
    }

    return <div key={item.id}>{linkContent}</div>;
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between p-3">
      {/* Brand Header */}
      <div>
        <div
          className={cn(
            "flex h-14 items-center justify-between px-2 mb-2 border-b border-border/40 pb-2",
            isCollapsed && "justify-center px-0"
          )}
        >
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-xs">
              <Clock className="h-5 w-5" />
            </div>
            {!isCollapsed && (
              <div className="flex flex-col">
                <span className="font-bold text-sm tracking-tight leading-none">{siteConfig.name}</span>
                <span className="text-[10px] text-muted-foreground font-medium uppercase mt-0.5 tracking-wider">
                  Workforce OS
                </span>
              </div>
            )}
          </div>

          {!isCollapsed && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleCollapse}
              className="h-8 w-8 hidden md:flex text-muted-foreground hover:text-foreground"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Navigation Items */}
        <nav className="space-y-6 pt-2">
          {navigationConfig.map((group) => (
            <div key={group.id} className="space-y-1">
              {!isCollapsed && (
                <p className="px-3 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground/80 mb-1">
                  {group.title}
                </p>
              )}
              <div className="space-y-1">
                {group.items.map(renderNavItem)}
              </div>
            </div>
          ))}
        </nav>
      </div>

      {/* Footer / Expand Toggle when Collapsed */}
      <div className="pt-4 border-t border-border/40">
        {isCollapsed ? (
          <Tooltip delayDuration={100}>
            <TooltipTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleCollapse}
                className="w-full h-9 text-muted-foreground hover:text-foreground hidden md:flex"
                aria-label="Expand sidebar"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </Button>
            </TooltipTrigger>
            <TooltipContent side="right">Expand Sidebar</TooltipContent>
          </Tooltip>
        ) : (
          <div className="px-2 py-1 flex items-center justify-between text-[11px] text-muted-foreground font-medium">
            <span>Shiftly v2.0.0</span>
            <span className="h-2 w-2 rounded-full bg-emerald-500" title="System Online" />
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar (Fixed) */}
      <aside
        className={cn(
          "hidden md:flex flex-col fixed left-0 top-0 z-30 h-screen border-r border-border bg-sidebar bg-card/60 backdrop-blur transition-all duration-300 ease-in-out",
          isCollapsed ? "w-[72px]" : "w-[280px]",
          className
        )}
        {...props}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer Overlay Backdrop */}
      {isMobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-background/80 backdrop-blur-xs md:hidden animate-in fade-in-0"
          onClick={toggleMobile}
          aria-hidden="true"
        />
      )}

      {/* Mobile Drawer Sidebar */}
      <aside
        className={cn(
          "fixed inset-y-0 left-0 z-50 w-[280px] border-r border-border bg-background shadow-xl md:hidden transition-transform duration-300 ease-in-out",
          isMobileOpen ? "translate-x-0" : "-translate-x-full"
        )}
      >
        <div className="absolute right-3 top-3 z-50">
          <Button
            variant="ghost"
            size="icon"
            onClick={toggleMobile}
            className="h-8 w-8 text-muted-foreground"
            aria-label="Close mobile menu"
          >
            <X className="h-4 w-4" />
          </Button>
        </div>
        {sidebarContent}
      </aside>
    </>
  );
}
