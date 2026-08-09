"use client";

import { useState, useEffect, useRef } from "react";
import { useSession, signOut } from "next-auth/react";
import Link from "next/link";
import { User, LogOut, Loader2, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Portal } from "@/components/ui/portal";

export function UserAvatarMenu() {
  const { data: session } = useSession();
  const [isOpen, setIsOpen] = useState(false);
  const [isLogoutConfirmOpen, setIsLogoutConfirmOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [imageError, setImageError] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  const userName = session?.user?.name || "Doctor";
  const userEmail = session?.user?.email || "Signed in with Google";
  const userAvatarUrl = session?.user?.image;
  const userInitials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .substring(0, 2)
    .toUpperCase();

  const [prevAvatarUrl, setPrevAvatarUrl] = useState(userAvatarUrl);
  if (userAvatarUrl !== prevAvatarUrl) {
    setPrevAvatarUrl(userAvatarUrl);
    setImageError(false);
  }


  // Close on outside click or Esc key
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsOpen(false);
        setIsLogoutConfirmOpen(false);
      }
    };

    if (isOpen || isLogoutConfirmOpen) {
      document.addEventListener("mousedown", handleClickOutside);
      document.addEventListener("keydown", handleKeyDown);
    }
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen, isLogoutConfirmOpen]);

  const handleSignOut = async () => {
    setIsLoggingOut(true);
    await signOut({ callbackUrl: "/login" });
  };

  return (
    <div ref={menuRef} className="relative">
      {/* Avatar Button Trigger */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="User Account Menu"
        className="h-9 w-9 rounded-full bg-primary/10 border border-primary/25 shadow-xs ring-2 ring-primary/10 hover:ring-primary/30 flex items-center justify-center overflow-hidden transition-all duration-200 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {userAvatarUrl && !imageError ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={userAvatarUrl}
            alt={userName}
            referrerPolicy="no-referrer"
            onError={() => setImageError(true)}
            className="h-full w-full object-cover"
          />
        ) : (
          <span className="text-xs font-black text-primary">{userInitials}</span>
        )}
      </button>

      {/* Floating Account Dropdown */}
      {isOpen && (
        <div className="absolute right-0 top-11 z-50 w-64 rounded-2xl bg-card border border-border/80 shadow-2xl p-2 space-y-1.5 animate-in fade-in-0 zoom-in-95">
          {/* Header Card inside Dropdown */}
          <div className="p-2.5 rounded-xl bg-muted/40 space-y-1">
            <div className="flex items-center gap-2.5">
              {userAvatarUrl && !imageError ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={userAvatarUrl}
                  alt={userName}
                  referrerPolicy="no-referrer"
                  onError={() => setImageError(true)}
                  className="h-9 w-9 rounded-full object-cover border border-primary/20 shrink-0"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-primary/10 text-primary flex items-center justify-center text-xs font-bold shrink-0">
                  {userInitials}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-bold text-foreground truncate">{userName}</h4>
                <p className="text-[11px] font-medium text-muted-foreground truncate">{userEmail}</p>
              </div>
            </div>

            {/* Google Connection Badge */}
            <div className="flex items-center gap-1.5 pt-1 text-[10px] font-semibold text-muted-foreground">
              <svg className="h-3 w-3 shrink-0" viewBox="0 0 24 24">
                <path
                  fill="#4285F4"
                  d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                />
                <path
                  fill="#34A853"
                  d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                />
                <path
                  fill="#FBBC05"
                  d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                />
                <path
                  fill="#EA4335"
                  d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                />
              </svg>
              <span>Connected with Google</span>
            </div>
          </div>

          <div className="h-px bg-border/60 my-1" />

          {/* Navigation Links */}
          <Link
            href="/profile"
            onClick={() => setIsOpen(false)}
            className="w-full flex items-center justify-between px-3 py-2 text-xs font-semibold text-foreground hover:bg-muted rounded-xl transition-colors cursor-pointer"
          >
            <div className="flex items-center gap-2">
              <User className="h-3.5 w-3.5 text-primary" />
              <span>My Profile</span>
            </div>
            <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
          </Link>

          <div className="h-px bg-border/60 my-1" />

          {/* Log Out Action Trigger */}
          <button
            type="button"
            onClick={() => {
              setIsOpen(false);
              setIsLogoutConfirmOpen(true);
            }}
            className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-colors cursor-pointer text-left"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            <span>Log Out</span>
          </button>
        </div>
      )}

      {/* Log Out Confirmation Dialog */}
      {isLogoutConfirmOpen && (
        <Portal>
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-xs p-4 animate-in fade-in-0">
            <div className="w-full max-w-sm bg-card rounded-3xl border border-border p-6 space-y-4 shadow-2xl animate-in zoom-in-95">
              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-2xl bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <LogOut className="h-5 w-5" />
                </div>
                <div className="space-y-1 min-w-0 flex-1">
                  <h3 className="text-base font-bold text-foreground">Log Out?</h3>
                  <p className="text-xs font-medium text-muted-foreground leading-relaxed">
                    You&apos;ll need to sign in with Google again to access Shiftly.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setIsLogoutConfirmOpen(false)}
                  disabled={isLoggingOut}
                  className="flex-1 h-11 rounded-xl text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </Button>
                <Button
                  type="button"
                  onClick={handleSignOut}
                  disabled={isLoggingOut}
                  className="flex-1 h-11 rounded-xl text-xs font-semibold bg-rose-600 hover:bg-rose-700 text-white shadow-sm cursor-pointer gap-2"
                >
                  {isLoggingOut ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Logging Out...</span>
                    </>
                  ) : (
                    <span>Log Out</span>
                  )}
                </Button>
              </div>
            </div>
          </div>
        </Portal>
      )}
    </div>
  );
}
