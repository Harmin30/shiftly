"use client";

import { useState, useEffect } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

export function useInstallPrompt() {
  const [deferredPrompt, setDeferredPrompt] = useState<BeforeInstallPromptEvent | null>(null);
  const [isStandalone, setIsStandalone] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return (
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone === true
    );
  });
  const [isDismissed, setIsDismissed] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("shiftly_pwa_dismissed") === "true";
  });
  const [isDelayedReady, setIsDelayedReady] = useState<boolean>(() => {
    if (typeof window === "undefined") return false;
    const visits = parseInt(localStorage.getItem("shiftly_visit_count") || "0", 10);
    return visits >= 2;
  });

  useEffect(() => {
    if (typeof window === "undefined") return;

    // Track visit count for smart delay
    const visits = parseInt(localStorage.getItem("shiftly_visit_count") || "0", 10) + 1;
    localStorage.setItem("shiftly_visit_count", visits.toString());

    let timer: NodeJS.Timeout;
    if (visits < 2) {
      timer = setTimeout(() => setIsDelayedReady(true), 30000);
    }

    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
    };

    const handleAppInstalled = () => {
      setDeferredPrompt(null);
      setIsStandalone(true);
    };

    window.addEventListener("beforeinstallprompt", handleBeforeInstall);
    window.addEventListener("appinstalled", handleAppInstalled);

    return () => {
      if (timer) clearTimeout(timer);
      window.removeEventListener("beforeinstallprompt", handleBeforeInstall);
      window.removeEventListener("appinstalled", handleAppInstalled);
    };
  }, []);

  const triggerInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === "accepted") {
      setDeferredPrompt(null);
      setIsStandalone(true);
    }
  };

  const dismissPrompt = () => {
    setIsDismissed(true);
    if (typeof window !== "undefined") {
      localStorage.setItem("shiftly_pwa_dismissed", "true");
    }
  };

  const shouldShowPrompt =
    !isStandalone &&
    !isDismissed &&
    isDelayedReady &&
    deferredPrompt !== null;

  return {
    shouldShowPrompt,
    isStandalone,
    triggerInstall,
    dismissPrompt,
  };
}
