"use client";

import {
  useState,
  useEffect,
  createContext,
  useContext,
  useCallback,
  useRef,
  type ReactNode,
} from "react";
import { CheckCircle2, AlertCircle, Info } from "lucide-react";

export type ToastType = "success" | "error" | "info";

export interface ToastMessage {
  id: string;
  title: string;
  type?: ToastType;
}

interface ToastContextType {
  toast: (title: string, options?: { description?: string; type?: ToastType }) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// ─── Individual pill toast ───────────────────────────────────────────────────
function ToastPill({
  toast,
  onRemove,
  position,
}: {
  toast: ToastMessage;
  onRemove: (id: string) => void;
  position: "top" | "bottom";
}) {
  const [visible, setVisible] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    // Slide-in on mount
    const mountTimer = setTimeout(() => setVisible(true), 10);

    // Auto-dismiss
    const dismissDelay = toast.type === "error" ? 4000 : 1800;
    timerRef.current = setTimeout(() => {
      setVisible(false);
      setTimeout(() => onRemove(toast.id), 300);
    }, dismissDelay);

    return () => {
      clearTimeout(mountTimer);
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [toast.id, toast.type, onRemove]);

  const isError = toast.type === "error";

  const pillBase =
    "pointer-events-auto flex items-center gap-2 px-4 py-0 rounded-full shadow-lg text-xs font-semibold select-none transition-all duration-300 ease-out will-change-transform whitespace-nowrap cursor-default";

  const pillColor = isError
    ? "bg-rose-950/95 text-rose-100 border border-rose-500/30 shadow-rose-900/30"
    : "bg-gray-900/95 text-white border border-white/10 shadow-black/20";

  const slideFrom = position === "top" ? "slide-in-from-top-3" : "slide-in-from-bottom-3";
  const slideTo = position === "top" ? "-translate-y-2 opacity-0" : "translate-y-2 opacity-0";

  return (
    <div
      style={{ height: "36px" }}
      className={[
        pillBase,
        pillColor,
        visible ? "opacity-100 translate-y-0" : `${slideTo}`,
        !visible ? "" : slideFrom,
      ].join(" ")}
    >
      {toast.type === "success" && (
        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
      )}
      {toast.type === "error" && (
        <AlertCircle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
      )}
      {toast.type === "info" && (
        <Info className="h-3.5 w-3.5 text-sky-400 shrink-0" />
      )}
      <span>{toast.title}</span>
    </div>
  );
}

// ─── Provider ────────────────────────────────────────────────────────────────
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const toast = useCallback(
    (title: string, options?: { description?: string; type?: ToastType }) => {
      const id = crypto.randomUUID();
      setToasts((prev) => [...prev.slice(-2), { id, title, type: options?.type ?? "success" }]);
    },
    []
  );

  const removeToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const errorToasts = toasts.filter((t) => t.type === "error");
  const infoToasts = toasts.filter((t) => t.type !== "error");

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}

      {/* ── Critical errors — top centre ── */}
      {errorToasts.length > 0 && (
        <div
          aria-live="assertive"
          className="fixed top-safe-or-4 left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-1.5 pointer-events-none"
          style={{ top: "max(env(safe-area-inset-top, 0px) + 12px, 16px)" }}
        >
          {errorToasts.map((t) => (
            <ToastPill key={t.id} toast={t} onRemove={removeToast} position="top" />
          ))}
        </div>
      )}

      {/* ── Success / Info — above bottom nav ── */}
      {infoToasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed left-1/2 -translate-x-1/2 z-[200] flex flex-col items-center gap-1.5 pointer-events-none"
          style={{
            // 80px = bottom nav height; 8px extra breathing room; safe-area for iPhone home indicator
            bottom: "calc(80px + 8px + env(safe-area-inset-bottom, 0px))",
          }}
        >
          {infoToasts.map((t) => (
            <ToastPill key={t.id} toast={t} onRemove={removeToast} position="bottom" />
          ))}
        </div>
      )}
    </ToastContext.Provider>
  );
}

// ─── Hook ────────────────────────────────────────────────────────────────────
export function useToast() {
  const context = useContext(ToastContext);
  if (!context) throw new Error("useToast must be used within a ToastProvider");
  return context;
}
