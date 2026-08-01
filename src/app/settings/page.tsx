"use client";

import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ContentArea } from "@/components/layout/content-area";
import { NotificationSettings } from "@/components/pwa/notification-settings";
import { PWAStatusCard } from "@/components/pwa/pwa-status-card";


export default function SettingsPage() {
  return (
    <AppShell>
      <PageHeader
        title="Settings & System Diagnostics"
        description="Manage native PWA notifications, permission preferences, and offline system diagnostics"
      />

      <ContentArea className="space-y-6 max-w-4xl">
        {/* Native PWA Notifications Section */}
        <NotificationSettings />

        {/* Offline & Service Worker Diagnostics Card */}
        <PWAStatusCard />
      </ContentArea>
    </AppShell>
  );
}
