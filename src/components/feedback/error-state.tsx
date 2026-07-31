import { AlertTriangle, RefreshCw } from "lucide-react";
import { Heading } from "@/components/typography/heading";
import { Text } from "@/components/typography/text";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export interface ErrorStateProps {
  title?: string;
  description?: string;
  onRetry?: () => void;
  retryText?: string;
  className?: string;
}

export function ErrorState({
  title = "Something went wrong",
  description = "An unexpected error occurred while loading this section.",
  onRetry,
  retryText = "Try Again",
  className,
}: ErrorStateProps) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center text-center p-6 sm:p-8 rounded-xl border border-danger/20 bg-danger/5 max-w-md mx-auto",
        className
      )}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-danger/10 text-danger mb-3">
        <AlertTriangle className="h-5 w-5" />
      </div>
      <Heading variant="h4" className="text-danger mb-1">
        {title}
      </Heading>
      <Text variant="small" muted className="mb-4 max-w-xs">
        {description}
      </Text>
      {onRetry && (
        <Button variant="outline" size="sm" onClick={onRetry} className="gap-2">
          <RefreshCw className="h-3.5 w-3.5" />
          <span>{retryText}</span>
        </Button>
      )}
    </div>
  );
}
