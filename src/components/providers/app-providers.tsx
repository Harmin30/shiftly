"use client";

import type { ReactNode } from "react";
import { ThemeProvider } from "./theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WorkJournalProvider } from "@/lib/store";
import { ToastProvider } from "@/components/ui/toast";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} forcedTheme="light">
      <TooltipProvider delayDuration={150}>
        <ToastProvider>
          <WorkJournalProvider>{children}</WorkJournalProvider>
        </ToastProvider>
      </TooltipProvider>
    </ThemeProvider>
  );
}
