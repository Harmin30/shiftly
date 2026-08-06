"use client";

import { useEffect, type ReactNode } from "react";
import { NotificationStore } from "@/lib/pwa/notification-store";
import dynamic from "next/dynamic";
import { NetworkStatusBanner } from "./network-status-banner";

const NotificationPermissionSheet = dynamic(
  () => import("./notification-permission-sheet").then((m) => m.NotificationPermissionSheet),
  { ssr: false }
);
const InstallBanner = dynamic(
  () => import("./install-banner").then((m) => m.InstallBanner),
  { ssr: false }
);
const UpdatePrompt = dynamic(
  () => import("./update-prompt").then((m) => m.UpdatePrompt),
  { ssr: false }
);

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
