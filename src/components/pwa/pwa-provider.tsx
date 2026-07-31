"use client";

import { useEffect, type ReactNode } from "react";
import { registerServiceWorker } from "@/lib/pwa/register-sw";
import { InstallBanner } from "./install-banner";
import { UpdatePrompt } from "./update-prompt";
import { NetworkStatusBanner } from "./network-status-banner";

interface PWAProviderProps {
  children: ReactNode;
}

export function PWAProvider({ children }: PWAProviderProps) {
  useEffect(() => {
    registerServiceWorker();
  }, []);

  return (
    <>
      <NetworkStatusBanner />
      {children}
      <InstallBanner />
      <UpdatePrompt />
    </>
  );
}
