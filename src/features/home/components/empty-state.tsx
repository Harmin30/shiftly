"use client";

import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { Button } from "@/components/ui/button";
import { Play } from "lucide-react";

export interface EmptyStateProps {
  onStartShift: () => void;
}

export function EmptyState({ onStartShift }: EmptyStateProps) {
  return (
    <div className="rounded-3xl border border-border/60 bg-card p-6 shadow-sm space-y-6 text-center">
      <div className="space-y-2 py-4">
        <Heading variant="h3" className="text-2xl font-bold tracking-tight text-foreground">
          No active shift
        </Heading>
        <Text variant="body" muted className="text-sm">
          Tap Start Shift when you begin work.
        </Text>
      </div>

      <Button
        size="lg"
        onClick={onStartShift}
        className="w-full h-12 min-h-[48px] rounded-2xl font-bold bg-primary text-primary-foreground hover:bg-primary/90 shadow-sm transition-all active:scale-[0.98] text-base cursor-pointer gap-2"
      >
        <Play className="h-5 w-5 fill-current" />
        <span>Start Shift</span>
      </Button>
    </div>
  );
}
