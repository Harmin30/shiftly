"use client";

import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Bell, BellOff, CheckCircle2, AlertCircle, Send, ShieldAlert } from "lucide-react";

import { PermissionManager } from "@/lib/pwa/permission-manager";
import { PushManagerService } from "@/lib/pwa/push-manager";
import { NotificationService, type NotificationPreferences } from "@/lib/pwa/notification-service";
import { useToast } from "@/components/ui/toast";

export function NotificationSettings() {
  const { toast } = useToast();
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [prefs, setPrefs] = useState<NotificationPreferences>(() => NotificationService.getPreferences());
  const [isRequesting, setIsRequesting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  useEffect(() => {
    if (PermissionManager.isSupported()) {
      setPermission(PermissionManager.getBrowserPermission());
    }
  }, []);

  const handleEnableNotifications = async () => {
    setIsRequesting(true);
    try {
      PermissionManager.resetSuppression();
      const res = await Notification.requestPermission();
      setPermission(res);

      if (res === "granted") {
        await PushManagerService.subscribeUser();
        toast("Notifications Enabled", {
          description: "You will now receive native PWA shift notifications.",
          type: "success",
        });
      } else {
        toast("Permission Denied", {
          description: "Notification permission was blocked or denied in your browser.",
          type: "error",
        });
      }
    } catch (err) {
      console.warn("[NotificationSettings] Enable error:", err);
    } finally {
      setIsRequesting(false);
    }
  };

  const handleTogglePref = (key: keyof NotificationPreferences, value: boolean) => {
    const updated = { ...prefs, [key]: value };
    setPrefs(updated);
    NotificationService.updatePreferences(updated);
    toast("Preference Updated", {
      description: "Your notification preference has been saved.",
      type: "success",
    });
  };

  const handleTestNotification = async () => {
    setIsTesting(true);
    await NotificationService.sendTestNotification();
    setIsTesting(false);
    toast("Test Notification Sent", {
      description: "A test notification was dispatched to your system tray.",
      type: "success",
    });
  };

  const renderStatusBadge = () => {
    if (permission === "granted") {
      return (
        <Badge className="bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20 font-semibold gap-1 px-2.5 py-0.5">
          <CheckCircle2 className="w-3.5 h-3.5" />
          Granted
        </Badge>
      );
    }
    if (permission === "denied") {
      return (
        <Badge variant="destructive" className="font-semibold gap-1 px-2.5 py-0.5">
          <BellOff className="w-3.5 h-3.5" />
          Denied / Blocked
        </Badge>
      );
    }
    return (
      <Badge variant="outline" className="bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20 font-semibold gap-1 px-2.5 py-0.5">
        <AlertCircle className="w-3.5 h-3.5" />
        Prompt Required
      </Badge>
    );
  };

  return (
    <Card className="border-border/60 shadow-xs">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="space-y-1">
            <CardTitle className="flex items-center gap-2 text-base font-semibold">
              <Bell className="w-4 h-4 text-cyan-500" />
              Native PWA Notifications
            </CardTitle>
            <CardDescription>
              Configure native mobile notification delivery for shift changes and upcoming schedules
            </CardDescription>
          </div>
          <div>{renderStatusBadge()}</div>
        </div>
      </CardHeader>

      <CardContent className="space-y-6">
        {/* Permission Action Controls */}
        <div className="p-4 rounded-xl bg-muted/30 border border-border/40 space-y-3">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <div className="text-xs space-y-1">
              <div className="font-semibold text-foreground">Browser Permission Status</div>
              <div className="text-muted-foreground">
                {permission === "granted" && "Shiftly is authorized to deliver background mobile notifications."}
                {permission === "denied" && "Notifications are blocked in your browser site settings."}
                {permission === "default" && "Enable notification permissions to stay updated on your shifts."}
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {permission !== "granted" && (
                <Button
                  onClick={handleEnableNotifications}
                  disabled={isRequesting}
                  size="sm"
                  className="text-xs bg-primary text-primary-foreground font-semibold gap-1.5"
                >
                  <Bell className="w-3.5 h-3.5" />
                  Enable Notifications
                </Button>
              )}

              {permission === "granted" && (
                <Button
                  onClick={handleTestNotification}
                  disabled={isTesting}
                  variant="outline"
                  size="sm"
                  className="text-xs gap-1.5"
                >
                  <Send className="w-3.5 h-3.5 text-cyan-500" />
                  Test Notification
                </Button>
              )}
            </div>
          </div>

          {/* Denied / Blocked Info Banner */}
          {permission === "denied" && (
            <div className="mt-3 p-3 rounded-lg bg-red-500/10 border border-red-500/20 text-xs text-red-700 dark:text-red-300 space-y-2">
              <div className="flex items-center gap-2 font-semibold">
                <ShieldAlert className="w-4 h-4 shrink-0 text-red-600 dark:text-red-400" />
                Notifications are blocked by browser settings
              </div>
              <p className="text-muted-foreground">
                To receive shift notifications, tap your browser site settings icon (padlock/tune symbol in URL bar) and reset Notification permissions to Allow.
              </p>
            </div>
          )}
        </div>

        {/* Notification Preference Toggles */}
        <div className="space-y-4">
          <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Notification Preferences
          </h4>

          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 rounded-xl border border-border/40 hover:bg-muted/20 transition-colors">
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-foreground">Upcoming Shift Reminders</div>
                <div className="text-xs text-muted-foreground">
                  Get notified before your shift starts and halfway through your shift
                </div>
              </div>
              <Switch
                checked={prefs.upcomingShiftReminders}
                onCheckedChange={(val) => handleTogglePref("upcomingShiftReminders", val)}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-border/40 hover:bg-muted/20 transition-colors">
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-foreground">Shift Change Alerts</div>
                <div className="text-xs text-muted-foreground">
                  Alerts when department transfers or schedule modifications occur
                </div>
              </div>
              <Switch
                checked={prefs.shiftChangeAlerts}
                onCheckedChange={(val) => handleTogglePref("shiftChangeAlerts", val)}
              />
            </div>

            <div className="flex items-center justify-between p-3 rounded-xl border border-border/40 hover:bg-muted/20 transition-colors">
              <div className="space-y-0.5">
                <div className="text-sm font-medium text-foreground">Future Announcement Notifications</div>
                <div className="text-xs text-muted-foreground">
                  Hospital announcements, team news, and system updates
                </div>
              </div>
              <Switch
                checked={prefs.announcements}
                onCheckedChange={(val) => handleTogglePref("announcements", val)}
              />
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
