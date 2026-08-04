"use client";

import { Skeleton } from "@/components/feedback/skeleton";

export function DashboardSkeleton() {
  return (
    <div className="max-w-md md:max-w-3xl lg:max-w-6xl mx-auto space-y-6 pb-20 pt-2 animate-in fade-in-0">
      {/* Header Skeleton */}
      <div className="space-y-2 px-1 pb-2">
        <div className="flex items-center justify-between">
          <Skeleton className="h-8 w-28 rounded-lg" />
          <Skeleton className="h-6 w-24 rounded-full" />
        </div>
        <Skeleton className="h-4 w-40 rounded-md" />
        <Skeleton className="h-3 w-20 rounded-md" />
      </div>

      {/* Grid Skeleton Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Primary Column Skeleton */}
        <div className="lg:col-span-7 space-y-6">
          <div className="rounded-3xl border border-border/60 bg-card p-6 space-y-6 shadow-sm">
            {/* Top Row: Shift Name & Hospital */}
            <div className="flex items-start justify-between">
              <div className="space-y-2">
                <Skeleton className="h-6 w-44 rounded-lg" />
                <Skeleton className="h-4 w-32 rounded-md" />
              </div>
              <Skeleton className="h-6 w-20 rounded-full" />
            </div>

            {/* Main Hero Card Block */}
            <div className="rounded-2xl bg-muted/40 border border-border/40 p-6 flex flex-col items-center justify-center space-y-3 h-32">
              <Skeleton className="h-3 w-20 rounded-md" />
              <Skeleton className="h-10 w-48 rounded-xl" />
              <Skeleton className="h-1.5 w-full rounded-full" />
            </div>

            {/* Action Buttons Row */}
            <div className="space-y-2 pt-2">
              <Skeleton className="h-12 w-full rounded-2xl" />
            </div>
          </div>

          {/* Today's Schedule Card Skeleton */}
          <div className="rounded-3xl border border-border/60 bg-card p-5 space-y-4 shadow-sm">
            <div className="flex items-center justify-between border-b border-border/40 pb-3">
              <Skeleton className="h-4 w-32 rounded-md" />
              <Skeleton className="h-8 w-24 rounded-xl" />
            </div>
            <div className="space-y-3">
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
          </div>
        </div>

        {/* Secondary Column Skeleton */}
        <div className="lg:col-span-5 space-y-6 pt-2">
          <div className="space-y-3">
            <div className="flex items-center justify-between px-1">
              <Skeleton className="h-5 w-32 rounded-md" />
              <Skeleton className="h-4 w-24 rounded-md" />
            </div>

            <div className="space-y-2.5">
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
              <Skeleton className="h-20 w-full rounded-2xl" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
