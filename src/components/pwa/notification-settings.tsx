"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCircle2, Send, BellOff, AlertCircle, PauseCircle } from "lucide-react";

import { NotificationService, type NotificationPreferences } from "@/lib/pwa/notification-service";
import { useNotificationStore } from "@/lib/pwa/notification-store";
import { useWorkJournalStore } from "@/lib/store";
import { useToast } from "@/components/ui/toast";

export function NotificationSettings() {
  const { toast } = useToast();
  const { isHydrated } = useWorkJournalStore();
  const { permission, subscription, isInitialized, requestPermission, subscribeDevice, sendTestNotification, isRequesting, isTesting } = useNotificationStore();
  const isReady = isHydrated && isInitialized;
  
  // Lazy state initializer for client & fallback defaults
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => NotificationService.getPreferences());

  const handleEnableNotifications = async () => {
    const res = await requestPermission();

    if (res === "granted") {
      toast("Notifications enabled", { type: "success" });
    } else {
      toast("Permission denied", { type: "error" });
    }
  };

  const handleSubscribeDevice = async () => {
    const res = await subscribeDevice();
    if (res.subscription) {
      toast("Push subscription active", { type: "success" });
    } else {
      const msg = res.error || "Subscription creation failed";
      console.error("[NotificationSettings] Push subscription failed:", msg);
      toast(`Push subscription failed: ${msg}`, { type: "error" });
    }
  };

  const handleTogglePref = (key: keyof NotificationPreferences, value: boolean) => {
    const updated = { ...prefs, [key]: value };
    setPrefs(updated);
    NotificationService.updatePreferences(updated);
    toast("Preferences saved", { type: "success" });
  };

  const handleTestNotification = async () => {
    await sendTestNotification();
    toast("Test notification sent", { type: "success" });
  };

  const isAnyCategoryActive =
    prefs.upcomingShiftReminders || prefs.shiftChangeAlerts || prefs.announcements;

  const isEnabled = isReady && permission === "granted" && isAnyCategoryActive;

  if (!isReady) {
    return (
      <Card className="rounded-3xl border border-border/60 shadow-xs overflow-hidden">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="space-y-2">
              <div className="h-5 w-32 bg-muted/60 rounded-lg animate-pulse" />
              <div className="h-3.5 w-56 bg-muted/40 rounded-lg animate-pulse" />
            </div>
            <div className="h-6 w-20 rounded-full bg-muted/60 animate-pulse" />
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="h-14 rounded-2xl bg-muted/30 animate-pulse" />
          <div className="space-y-2.5 pt-1">
            <div className="h-12 rounded-2xl bg-muted/20 animate-pulse" />
            <div className="h-12 rounded-xl bg-muted/20 animate-pulse" />
            <div className="h-12 rounded-xl bg-muted/20 animate-pulse" />
          </div>
        </CardContent>
      </Card>
    );
  }

  const renderStatusBadge = () => {
    if (permission === "granted") {
      if (!isAnyCategoryActive) {
        return (
          <Badge
            variant="outline"
            className="bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20 font-semibold gap-1.5 px-2.5 py-1 text-xs rounded-full inline-flex items-center"
          >
            <PauseCircle className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 shrink-0" />
            Paused
          </Badge>
        );
      }

      return (
        <Badge
          variant="outline"
          className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-semibold gap-1.5 px-2.5 py-1 text-xs rounded-full inline-flex items-center"
        >
          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
          Enabled
        </Badge>
      );
    }

    if (permission === "denied") {
      return (
        <Badge
          variant="outline"
          className="bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20 font-semibold gap-1.5 px-2.5 py-1 text-xs rounded-full inline-flex items-center"
        >
          <BellOff className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400 shrink-0" />
          Disabled
        </Badge>
      );
    }

    if (typeof window !== "undefined" && !("Notification" in window)) {
      return (
        <Badge
          variant="outline"
          className="bg-slate-500/10 text-slate-600 dark:text-slate-400 border-slate-500/20 font-semibold gap-1.5 px-2.5 py-1 text-xs rounded-full inline-flex items-center"
        >
          <AlertCircle className="w-3.5 h-3.5 text-slate-600 dark:text-slate-400 shrink-0" />
          Unavailable
        </Badge>
      );
    }

    return (
      <Badge
        variant="outline"
        className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-semibold gap-1.5 px-2.5 py-1 text-xs rounded-full inline-flex items-center"
      >
        <AlertCircle className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 shrink-0" />
        Permission Required
      </Badge>
    );
  };

  return (
    <Card className="rounded-3xl border border-border/60 shadow-xs overflow-hidden">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-bold">
              <Bell className="w-4 h-4 text-primary" />
              Notifications
            </CardTitle>
            <CardDescription className="text-xs">
              {permission === "granted" && !subscription ? (
                "Permission granted. Device push subscription is not yet active."
              ) : permission === "granted" && !isAnyCategoryActive ? (
                "All notification categories are currently paused."
              ) : isEnabled ? (
                "Shift reminders and hospital alerts are ready."
              ) : (
                "Enable notifications to stay updated on your hospital schedule."
              )}
            </CardDescription>
          </div>
          <div>{renderStatusBadge()}</div>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Enable Button (If disabled) */}
        {permission !== "granted" && (
          <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xs">
            <div className="space-y-0.5 text-xs">
              <span className="font-bold text-amber-950 dark:text-amber-300 block text-sm">
                Notifications are disabled
              </span>
              <p className="text-amber-800 dark:text-amber-200/90 font-medium leading-relaxed">
                Turn on notifications so you never miss shift changes or mid-shift reminders.
              </p>
            </div>
            <Button
              onClick={handleEnableNotifications}
              disabled={isRequesting}
              size="sm"
              className="text-xs bg-amber-600 hover:bg-amber-700 text-white font-bold rounded-xl gap-1.5 shrink-0 cursor-pointer shadow-xs min-h-[38px] px-4 self-stretch sm:self-auto"
            >
              <Bell className="w-4 h-4" />
              {isRequesting ? "Enabling..." : "Enable Notifications"}
            </Button>
          </div>
        )}

        {/* Subscribe Device Recovery Card — Clean Apple/Notion/Linear style */}
        {permission === "granted" && !subscription && (
          <div className="p-6 rounded-[24px] bg-[#FFFDF8] dark:bg-amber-950/20 border border-[#F6D78B]/70 dark:border-amber-500/30 shadow-xs transition-all duration-150 animate-in fade-in-0 zoom-in-95">
            {/* Header row: Icon + Title + Status Chip */}
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-amber-100/80 dark:bg-amber-900/50 border border-amber-200/80 dark:border-amber-700/50 flex items-center justify-center shrink-0">
                  <Bell className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                </div>
                <h3 className="text-[18px] font-semibold text-[#111827] dark:text-neutral-100 tracking-tight">
                  Push subscription pending
                </h3>
              </div>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200/60 dark:border-amber-800/50 shrink-0">
                <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse" />
                Pending Setup
              </span>
            </div>

            {/* Body Description */}
            <p className="mt-3 text-sm text-[#6B7280] dark:text-neutral-400 leading-relaxed max-w-xl">
              Notifications are already allowed. This device just needs to complete push registration to receive shift reminders even when the app is closed.
            </p>

            {/* Primary Action Button — Shiftly Blue */}
            <Button
              onClick={handleSubscribeDevice}
              disabled={isRequesting}
              className="mt-5 w-full h-[48px] rounded-[16px] bg-primary hover:bg-primary/90 text-primary-foreground font-medium text-sm gap-2 shadow-xs cursor-pointer transition-all duration-150 active:scale-[0.99]"
            >
              <Bell className="w-4 h-4" />
              {isRequesting ? "Activating Push Notifications..." : "Activate Push Notifications"}
            </Button>
          </div>
        )}

        {/* 3 Essential Toggles */}
        <div className="space-y-2.5 pt-1">
          <div className="flex items-center justify-between p-3 rounded-2xl border border-border/40 hover:bg-muted/20 transition-colors">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-foreground">Shift Reminders</div>
              <div className="text-xs text-muted-foreground">
                Upcoming shift alerts and mid-shift reminders
              </div>
            </div>
            <Switch
              checked={prefs.upcomingShiftReminders}
              onCheckedChange={(val) => handleTogglePref("upcomingShiftReminders", val)}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-border/40 hover:bg-muted/20 transition-colors">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-foreground">Department Alerts</div>
              <div className="text-xs text-muted-foreground">
                Instant alerts for department transfers or schedule changes
              </div>
            </div>
            <Switch
              checked={prefs.shiftChangeAlerts}
              onCheckedChange={(val) => handleTogglePref("shiftChangeAlerts", val)}
            />
          </div>

          <div className="flex items-center justify-between p-3 rounded-xl border border-border/40 hover:bg-muted/20 transition-colors">
            <div className="space-y-0.5">
              <div className="text-sm font-semibold text-foreground">Announcements</div>
              <div className="text-xs text-muted-foreground">
                Hospital announcements and system updates
              </div>
            </div>
            <Switch
              checked={prefs.announcements}
              onCheckedChange={(val) => handleTogglePref("announcements", val)}
            />
          </div>
        </div>

        {/* Small Secondary Action & Push Subscription Status */}
        {permission === "granted" && (
          <div className="pt-2 flex items-center justify-between text-[11px] text-muted-foreground border-t border-border/30 mt-1">
            <div className="flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${subscription ? "bg-emerald-500" : "bg-amber-500"}`} />
              <span>
                Push Subscription: {subscription ? "Active (Registered)" : "Pending Setup"}
              </span>
            </div>
            <Button
              onClick={handleTestNotification}
              disabled={isTesting}
              variant="ghost"
              size="sm"
              className="text-xs h-7 gap-1.5 text-muted-foreground hover:text-foreground cursor-pointer px-2"
            >
              <Send className="w-3 h-3 text-primary" />
              <span>{isTesting ? "Sending..." : "Test Notification"}</span>
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
