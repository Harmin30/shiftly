"use client";

import { useEffect, useState, type ReactNode } from "react";
import { motion, AnimatePresence, type PanInfo } from "framer-motion";
import { X } from "lucide-react";
import { Portal } from "./portal";
import { cn } from "@/lib/utils";

export interface BottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  title?: ReactNode;
  description?: ReactNode;
  children: ReactNode;
  className?: string;
  showCloseButton?: boolean;
  showDragHandle?: boolean;
  snapPoints?: number[];
}

function useIsMobile() {
  const [isMobile, setIsMobile] = useState<boolean>(false);

  useEffect(() => {
    const checkMobile = () => {
      setIsMobile(window.innerWidth < 640);
    };
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);

  return isMobile;
}

const springConfig = {
  type: "spring" as const,
  stiffness: 380,
  damping: 34,
  mass: 0.9,
};

export function BottomSheet({
  isOpen,
  onClose,
  title,
  description,
  children,
  className,
  showCloseButton = true,
  showDragHandle = true,
}: BottomSheetProps) {
  const isMobile = useIsMobile();

  // Lock body scroll when open
  useEffect(() => {
    if (!isOpen) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [isOpen]);

  // Keyboard Escape listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const handleDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 100 || info.velocity.y > 500) {
      onClose();
    }
  };

  return (
    <Portal>
      <AnimatePresence>
        {isOpen && (
          <div
            role="dialog"
            aria-modal="true"
            className={cn(
              "fixed inset-0 z-50 flex p-0 sm:p-4",
              isMobile ? "items-end justify-center" : "items-center justify-center"
            )}
          >
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={onClose}
              className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            />

            {/* Mobile Sheet vs Desktop Modal */}
            {isMobile ? (
              <motion.div
                key="bottom-sheet-mobile"
                initial={{ y: "100%" }}
                animate={{ y: 0 }}
                exit={{ y: "100%" }}
                transition={springConfig}
                drag="y"
                dragConstraints={{ top: 0 }}
                dragElastic={{ top: 0, bottom: 0.5 }}
                onDragEnd={handleDragEnd}
                className={cn(
                  "relative z-10 w-full max-h-[90vh] bg-card rounded-t-3xl border-t border-x border-border/80 shadow-2xl flex flex-col overflow-hidden text-card-foreground select-none",
                  className
                )}
              >
                {/* Drag Handle Capsule */}
                {showDragHandle && (
                  <div className="pt-3 pb-1.5 flex justify-center cursor-grab active:cursor-grabbing shrink-0">
                    <div className="h-1.5 w-12 rounded-full bg-muted-foreground/30" />
                  </div>
                )}

                {/* Header */}
                {(title || showCloseButton) && (
                  <div className="flex items-center justify-between px-6 pt-1 pb-3 border-b border-border/40 shrink-0">
                    <div>
                      {title && typeof title === "string" ? (
                        <h3 className="text-lg font-bold text-foreground tracking-tight">{title}</h3>
                      ) : (
                        title
                      )}
                      {description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                      )}
                    </div>
                    {showCloseButton && (
                      <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4 select-text">
                  {children}
                </div>
              </motion.div>
            ) : (
              <motion.div
                key="bottom-sheet-desktop"
                initial={{ opacity: 0, scale: 0.95, y: 8 }}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.95, y: 8 }}
                transition={{ duration: 0.2, ease: "easeOut" }}
                className={cn(
                  "relative z-10 w-full max-w-lg max-h-[85vh] bg-card rounded-3xl border border-border/80 shadow-2xl flex flex-col overflow-hidden text-card-foreground",
                  className
                )}
              >
                {/* Desktop Header */}
                {(title || showCloseButton) && (
                  <div className="flex items-center justify-between px-6 py-4 border-b border-border/40 shrink-0">
                    <div>
                      {title && typeof title === "string" ? (
                        <h3 className="text-lg font-bold text-foreground tracking-tight">{title}</h3>
                      ) : (
                        title
                      )}
                      {description && (
                        <p className="text-xs text-muted-foreground mt-0.5">{description}</p>
                      )}
                    </div>
                    {showCloseButton && (
                      <button
                        type="button"
                        onClick={onClose}
                        aria-label="Close"
                        className="h-8 w-8 rounded-full bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors cursor-pointer shrink-0"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}

                {/* Content */}
                <div className="flex-1 overflow-y-auto p-6 space-y-4">
                  {children}
                </div>
              </motion.div>
            )}
          </div>
        )}
      </AnimatePresence>
    </Portal>
  );
}
