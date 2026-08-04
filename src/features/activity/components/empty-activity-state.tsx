"use client";

import Link from "next/link";
import { Activity, CalendarPlus } from "lucide-react";
import { Button } from "@/components/ui/button";

export function EmptyActivityState() {
  return (
    <div className="py-12 px-6 text-center space-y-4 bg-card rounded-3xl border border-border/60 shadow-2xs max-w-lg mx-auto my-6">
      <div className="h-14 w-14 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center mx-auto text-primary">
        <Activity className="h-7 w-7" />
      </div>

      <div className="space-y-1.5">
        <h4 className="text-lg font-black text-foreground tracking-tight">
          No completed shifts yet.
        </h4>
        <p className="text-xs text-muted-foreground max-w-sm mx-auto font-medium leading-relaxed">
          Your completed shifts will appear here together with monthly summaries, department insights, and detailed work history.
        </p>
      </div>

      <div className="pt-2">
        <Link href="/home">
          <Button
            size="sm"
            className="rounded-xl font-bold bg-primary text-primary-foreground text-xs gap-1.5 cursor-pointer shadow-xs"
          >
            <CalendarPlus className="h-4 w-4" />
            <span>Go to Dashboard to Log Work</span>
          </Button>
        </Link>
      </div>
    </div>
  );
}
