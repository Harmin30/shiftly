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
    let idleId: number | null = null;
    let timeoutId: ReturnType<typeof setTimeout> | null = null;

    if (typeof window !== "undefined" && "requestIdleCallback" in window) {
      idleId = window.requestIdleCallback(() => {
        NotificationStore.initialize();
      });
    } else {
      timeoutId = setTimeout(() => {
        NotificationStore.initialize();
      }, 100);
    }

    return () => {
      if (idleId !== null && typeof window !== "undefined" && "cancelIdleCallback" in window) {
        window.cancelIdleCallback(idleId);
      }
      if (timeoutId) clearTimeout(timeoutId);
    };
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
