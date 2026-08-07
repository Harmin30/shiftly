"use client";

import { useEffect, type ReactNode } from "react";
import { SessionProvider } from "next-auth/react";
import { ThemeProvider } from "./theme-provider";
import { TooltipProvider } from "@/components/ui/tooltip";
import { WorkJournalProvider } from "@/lib/store";
import { ToastProvider } from "@/components/ui/toast";
import { PWAProvider } from "@/components/pwa/pwa-provider";
import { StartupLoader } from "@/components/ui/startup-loader";
import { StartupLogger } from "@/lib/utils/startup-logger";

interface AppProvidersProps {
  children: ReactNode;
}

export function AppProviders({ children }: AppProvidersProps) {
  StartupLogger.markReactMounted();

  useEffect(() => {
    StartupLogger.markProvidersReady();
  }, []);

  return (
    <SessionProvider>
      <ThemeProvider forcedTheme="light">
        <TooltipProvider delayDuration={150}>
          <ToastProvider>
            <WorkJournalProvider>
              <PWAProvider>
                <StartupLoader>{children}</StartupLoader>
              </PWAProvider>
            </WorkJournalProvider>
          </ToastProvider>
        </TooltipProvider>
      </ThemeProvider>
    </SessionProvider>
  );
}
