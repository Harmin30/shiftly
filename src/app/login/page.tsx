"use client";

import { useState } from "react";
import { signIn } from "next-auth/react";
import { Stethoscope, ShieldCheck, CheckCircle2, Loader2 } from "lucide-react";
import { AppIcon } from "@/components/ui/app-icon";

export default function LoginPage() {
  const [isAuthenticating, setIsAuthenticating] = useState<boolean>(false);

  const handleGoogleLogin = async () => {
    try {
      setIsAuthenticating(true);
      await signIn("google", { callbackUrl: "/home" });
    } catch {
      setIsAuthenticating(false);
    }
  };

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between p-6 bg-background text-foreground overflow-hidden select-none animate-in fade-in-0 slide-in-from-bottom-2 duration-300">
      {/* Soft Background Depth & Gradient Orbs */}
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 w-[600px] h-[600px] bg-gradient-to-b from-primary/15 via-primary/5 to-transparent rounded-full blur-3xl pointer-events-none" />
      <div className="absolute top-1/3 -right-32 w-80 h-80 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-80 h-80 bg-primary/10 rounded-full blur-3xl pointer-events-none" />

      {/* Faint Medical Grid Pattern */}
      <div className="absolute inset-0 bg-[radial-gradient(#cbd5e1_1px,transparent_1px)] dark:bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:20px_20px] opacity-40 pointer-events-none" />

      {/* Background Blurred Product Preview Mockup */}
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[340px] sm:w-[420px] pointer-events-none opacity-25 dark:opacity-15 blur-[5px] scale-95 transition-all">
        <div className="p-5 rounded-3xl bg-card/90 border border-primary/30 shadow-2xl space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
              <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wider">Active Shift</span>
            </div>
            <span className="text-xs font-mono font-bold text-primary">08:00 AM → 08:00 PM</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-base font-black text-foreground">St. Jude Medical Center</span>
            <span className="text-xs font-bold text-primary bg-primary/10 px-2 py-0.5 rounded-lg border border-primary/20">ICU</span>
          </div>
          <div className="space-y-1 pt-1.5 border-t border-border/40">
            <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Department Timeline</span>
            <div className="flex items-center gap-2 text-xs font-semibold text-foreground">
              <span>ICU (6h)</span>
              <span className="text-muted-foreground/60">→</span>
              <span>General Ward (4h)</span>
              <span className="text-muted-foreground/60">→</span>
              <span>Emergency (2h)</span>
            </div>
          </div>
        </div>
      </div>

      {/* Top Header / Branding */}
      <header className="relative z-10 w-full flex items-center justify-between pt-4 max-w-sm sm:max-w-md mx-auto">
        <div className="flex items-center gap-2.5">
          <div className="h-10 w-10 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center text-primary shadow-xs">
            <AppIcon icon={Stethoscope} className="h-5 w-5 text-primary" />
          </div>
          <div>
            <div className="flex items-center gap-1.5">
              <span className="text-lg font-black tracking-tight text-foreground">Shiftly</span>
              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-md bg-primary/15 text-primary border border-primary/20">v2.0</span>
            </div>
            <span className="text-[11px] font-semibold text-muted-foreground block -mt-0.5">Workforce OS for Healthcare</span>
          </div>
        </div>

        <div className="flex items-center gap-1 text-[11px] font-bold text-muted-foreground/80 bg-muted/40 px-2.5 py-1 rounded-full border border-border/40">
          <ShieldCheck className="h-3 w-3 text-emerald-500" />
          <span>HIPAA Ready</span>
        </div>
      </header>

      {/* Main Login Card Section */}
      <main className="relative z-10 w-full max-w-sm sm:max-w-md mx-auto text-center space-y-6 my-auto pt-6 pb-4">
        {/* Headline & Subtitle */}
        <div className="space-y-2.5">
          <h1 className="text-3xl sm:text-4xl font-black tracking-tight text-foreground leading-[1.15]">
            Every shift. Every dept. <br />
            <span className="bg-gradient-to-r from-primary via-teal-500 to-emerald-500 bg-clip-text text-transparent">
              One place.
            </span>
          </h1>
          <p className="text-xs sm:text-sm font-medium text-muted-foreground max-w-xs mx-auto">
            Designed for doctors to log shifts, track transfers, and manage worked hours effortlessly.
          </p>
        </div>

        {/* Value Proposition Pills */}
        <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
          <div className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-card/80 border border-border/60 text-foreground shadow-2xs">
            <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
            <span>Shift Tracking</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-card/80 border border-border/60 text-foreground shadow-2xs">
            <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
            <span>Dept Transfers</span>
          </div>
          <div className="flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-card/80 border border-border/60 text-foreground shadow-2xs">
            <CheckCircle2 className="h-3 w-3 text-primary shrink-0" />
            <span>Smart Analytics</span>
          </div>
        </div>

        {/* Google OAuth Login Action */}
        <div className="space-y-3 pt-3">
          <button
            type="button"
            disabled={isAuthenticating}
            onClick={handleGoogleLogin}
            className="w-full h-13 rounded-2xl bg-card border border-border/80 hover:border-primary/40 text-foreground font-bold text-sm flex items-center justify-center gap-3 shadow-md hover:shadow-lg hover:-translate-y-0.5 transition-all duration-200 cursor-pointer active:scale-[0.99] disabled:opacity-80"
          >
            {isAuthenticating ? (
              <div className="flex items-center gap-2 text-primary font-bold">
                <Loader2 className="h-4 w-4 animate-spin text-primary" />
                <span>Authenticating with Google...</span>
              </div>
            ) : (
              <>
                {/* Google Icon SVG */}
                <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24">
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
                <span>Continue with Google</span>
              </>
            )}
          </button>

          {/* Security & Trust Micro Badges */}
          <div className="flex items-center justify-center gap-2 text-[10px] font-semibold text-muted-foreground/80">
            <span className="flex items-center gap-1">🔒 Secure OAuth</span>
            <span>•</span>
            <span>No passwords stored</span>
            <span>•</span>
            <span>Powered by Google</span>
          </div>
        </div>
      </main>

      {/* Footer Legal Links */}
      <footer className="relative z-10 w-full text-center pb-2 text-[11px] text-muted-foreground font-medium flex items-center justify-center gap-4">
        <a href="#" className="hover:text-foreground transition-colors">
          Privacy Policy
        </a>
        <span>•</span>
        <a href="#" className="hover:text-foreground transition-colors">
          Terms of Service
        </a>
        <span>•</span>
        <span className="text-muted-foreground/60">© 2026 Shiftly</span>
      </footer>
    </div>
  );
}
