"use client";

import type { ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "./theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WorkJournalProvider } from "@/lib/store";
import { ToastProvider } from "@/components/ui/toast";
import { PWAProvider } from "@/components/pwa/pwa-provider";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  return (
    <SessionProvider>
      <ThemeProvider attribute="class" defaultTheme="light" enableSystem={false} forcedTheme="light">
        <TooltipProvider delayDuration={150}>
          <ToastProvider>
            <PWAProvider>
              <WorkJournalProvider>{children}</WorkJournalProvider>
            </PWAProvider>
          </ToastProvider>
        </TooltipProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
