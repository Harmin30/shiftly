"use client";

import type { HTMLAttributes, ReactNode } from "react";
import { AppShellProvider, useAppShell } from "./app-shell-provider";
import { Sidebar } from "./sidebar";
import { Header } from "./header";
import { Footer } from "./footer";
import { BottomNav } from "./bottom-nav";
import { PageContainer } from "./page-container";
import { cn } from "@/lib/utils";

export interface AppShellInnerProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
}

function AppShellInner({ children, className, ...props }: AppShellInnerProps) {
  const { isCollapsed } = useAppShell();

  return (
    <div data-app-shell className="min-h-screen bg-background text-foreground flex flex-col antialiased pb-16 md:pb-0">
      <Sidebar />
      <Header />
      <main
        className={cn(
          "flex-1 transition-all duration-300 ease-in-out",
          isCollapsed ? "md:pl-[72px]" : "md:pl-[280px]",
          className
        )}
        {...props}
      >
        <PageContainer>{children}</PageContainer>
      </main>
      <Footer className={cn("transition-all duration-300 hidden md:block", isCollapsed ? "md:pl-[72px]" : "md:pl-[280px]")} />
      <BottomNav />
    </div>
  );
}

export interface AppShellProps extends AppShellInnerProps {
  initialCollapsed?: boolean;
}

export function AppShell({ children, initialCollapsed = false, ...props }: AppShellProps) {
  return (
    <AppShellProvider initialCollapsed={initialCollapsed}>
      <AppShellInner {...props}>{children}</AppShellInner>
    </AppShellProvider>
  );
}
