"use client";

import { useState, useEffect } from "react";
import { Bell, ShieldCheck, Clock, Calendar, CheckCircle, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { PermissionManager } from "@/lib/pwa/permission-manager";
import { PushManagerService } from "@/lib/pwa/push-manager";
import { NotificationAnalytics } from "@/lib/pwa/notification-analytics";

interface NotificationPermissionSheetProps {
  onPermissionChanged?: (status: NotificationPermission) => void;
}

export function NotificationPermissionSheet({ onPermissionChanged }: NotificationPermissionSheetProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [isRequesting, setIsRequesting] = useState(false);

  useEffect(() => {
    // Check if permission sheet should auto-display based on 7-day rule & never prompt flag
    if (PermissionManager.shouldShowPermissionSheet()) {
      const timer = setTimeout(() => {
        setIsOpen(true);
        NotificationAnalytics.trackEvent("permission_prompt_shown");
      }, 1500); // Gentle 1.5s delay after page load
      return () => clearTimeout(timer);
    }
  }, []);

  if (!isOpen) return null;

  const handleEnable = async () => {
    setIsRequesting(true);
    try {
      // Trigger native browser permission dialog ONLY after user clicks Enable Notifications
      const permission = await Notification.requestPermission();
      
      if (permission === "granted") {
        NotificationAnalytics.trackEvent("permission_granted");
        await PushManagerService.subscribeUser();
      } else {
        NotificationAnalytics.trackEvent("permission_denied");
      }

      if (onPermissionChanged) {
        onPermissionChanged(permission);
      }
    } catch (err) {
      console.warn("[PermissionSheet] Error requesting notification permission:", err);
    } finally {
      setIsRequesting(false);
      setIsOpen(false);
    }
  };

  const handleMaybeLater = () => {
    PermissionManager.recordMaybeLater();
    NotificationAnalytics.trackEvent("permission_maybe_later");
    setIsOpen(false);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-4 bg-background/80 backdrop-blur-xs animate-in fade-in-0 duration-200">
      <div className="w-full max-w-md rounded-2xl bg-card border border-border shadow-2xl overflow-hidden animate-in slide-in-from-bottom-5 duration-300">
        {/* Header gradient banner */}
        <div className="relative p-6 bg-gradient-to-br from-cyan-500/10 via-primary/10 to-transparent border-b border-border/40">
          <button
            onClick={handleMaybeLater}
            className="absolute top-4 right-4 p-1 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-colors"
            aria-label="Close"
          >
            <X className="w-4 h-4" />
          </button>
          
          <div className="flex items-center gap-3">
            <div className="p-3 rounded-2xl bg-primary text-primary-foreground shadow-md shadow-primary/20">
              <Bell className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground leading-snug">
                🔔 Stay on top of your shifts
              </h3>
              <p className="text-xs text-muted-foreground mt-0.5">
                Native PWA notifications for hospital schedules
              </p>
            </div>
          </div>
        </div>

        {/* Benefits List */}
        <div className="p-6 space-y-4">
          <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
            Receive real-time alerts for:
          </p>

          <div className="space-y-3 text-sm">
            <div className="flex items-start gap-3 p-2.5 rounded-xl bg-muted/30 border border-border/30">
              <Clock className="w-4 h-4 text-cyan-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-foreground">Shift changes & department transfers</span>
                <p className="text-xs text-muted-foreground mt-0.5">Instant alerts when shift details are updated</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-2.5 rounded-xl bg-muted/30 border border-border/30">
              <Calendar className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-foreground">Upcoming shift & halfway reminders</span>
                <p className="text-xs text-muted-foreground mt-0.5">Timely reminders before your shift begins and mid-shift</p>
              </div>
            </div>

            <div className="flex items-start gap-3 p-2.5 rounded-xl bg-muted/30 border border-border/30">
              <ShieldCheck className="w-4 h-4 text-purple-500 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold text-foreground">Important schedule updates</span>
                <p className="text-xs text-muted-foreground mt-0.5">Hospital announcements & leave approvals</p>
              </div>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="pt-2 space-y-2">
            <Button
              onClick={handleEnable}
              disabled={isRequesting}
              className="w-full h-11 bg-primary text-primary-foreground hover:bg-primary/90 font-semibold rounded-xl gap-2 shadow-md shadow-primary/20"
            >
              {isRequesting ? (
                "Requesting Browser Permission..."
              ) : (
                <>
                  <CheckCircle className="w-4 h-4" />
                  Enable Notifications
                </>
              )}
            </Button>

            <Button
              onClick={handleMaybeLater}
              variant="ghost"
              className="w-full text-xs text-muted-foreground hover:text-foreground h-9"
            >
              Maybe Later
            </Button>
          </div>
        </div>
      </div>
    </div>
  );
}
