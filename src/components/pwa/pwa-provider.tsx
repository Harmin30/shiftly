"use client";

import { useEffect, type ReactNode } from "react";
import { registerServiceWorker } from "@/lib/pwa/register-sw";
import { NotificationService } from "@/lib/pwa/notification-service";
import { NotificationPermissionSheet } from "./notification-permission-sheet";
import { InstallBanner } from "./install-banner";
import { UpdatePrompt } from "./update-prompt";
import { NetworkStatusBanner } from "./network-status-banner";

interface PWAProviderProps {
  children: ReactNode;
}

export function PWAProvider({ children }: PWAProviderProps) {
  useEffect(() => {
    registerServiceWorker();
    NotificationService.initialize();
  }, []);

  return (
    <>
      <NetworkStatusBanner />
      {children}
      <InstallBanner />
      <UpdatePrompt />
      <NotificationPermissionSheet />
    </>
  );
}
