"use client";

import { createContext, useContext, useState, type ReactNode } from "react";

export interface AppShellContextType {
  isCollapsed: boolean;
  setIsCollapsed: (collapsed: boolean | ((prev: boolean) => boolean)) => void;
  toggleCollapse: () => void;

  isMobileOpen: boolean;
  setIsMobileOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  toggleMobile: () => void;

  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  toggleSearch: () => void;

  activeHref: string;
  setActiveHref: (href: string) => void;
}

const AppShellContext = createContext<AppShellContextType | undefined>(undefined);

export interface AppShellProviderProps {
  children: ReactNode;
  initialCollapsed?: boolean;
}

export function AppShellProvider({
  children,
  initialCollapsed = false,
}: AppShellProviderProps) {
  const [isCollapsed, setIsCollapsed] = useState<boolean>(initialCollapsed);
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [activeHref, setActiveHref] = useState<string>("/");

  const toggleCollapse = () => setIsCollapsed((prev) => !prev);
  const toggleMobile = () => setIsMobileOpen((prev) => !prev);
  const toggleSearch = () => setIsSearchOpen((prev) => !prev);

  return (
    <AppShellContext.Provider
      value={{
        isCollapsed,
        setIsCollapsed,
        toggleCollapse,
        isMobileOpen,
        setIsMobileOpen,
        toggleMobile,
        isSearchOpen,
        setIsSearchOpen,
        toggleSearch,
        activeHref,
        setActiveHref,
      }}
    >
      {children}
    </AppShellContext.Provider>
  );
}

export function useAppShell(): AppShellContextType {
  const context = useContext(AppShellContext);
  if (!context) {
    throw new Error("useAppShell must be used within an AppShellProvider");
  }
  return context;
}
