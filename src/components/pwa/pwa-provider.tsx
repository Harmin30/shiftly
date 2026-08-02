"use client";

import { useEffect, type ReactNode } from "react";
import { NotificationStore } from "@/lib/pwa/notification-store";
import { NotificationPermissionSheet } from "./notification-permission-sheet";
import { InstallBanner } from "./install-banner";
import { UpdatePrompt } from "./update-prompt";
import { NetworkStatusBanner } from "./network-status-banner";

interface PWAProviderProps {
  children: ReactNode;
}

export function PWAProvider({ children }: PWAProviderProps) {
  useEffect(() => {
    NotificationStore.initialize();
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
