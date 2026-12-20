"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { AlertCircle, CheckCircle2, Info, X } from "lucide-react";

export type ToastVariant = "success" | "error" | "info";

export interface ToastItem {
  id: string;
  variant: ToastVariant;
  message: string;
}

export interface ToastContextValue {
  success: (message: string) => void;
  error: (message: string) => void;
  info: (message: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

const AUTO_DISMISS_MS = 5000;

const VARIANT_STYLES: Record<
  ToastVariant,
  { border: string; iconColor: string; Icon: typeof CheckCircle2 }
> = {
  success: {
    border: "border-emerald-400/40",
    iconColor: "text-emerald-400",
    Icon: CheckCircle2,
  },
  error: {
    border: "border-red-400/40",
    iconColor: "text-red-400",
    Icon: AlertCircle,
  },
  info: {
    border: "border-primary-blue/50",
    iconColor: "text-primary-yellow",
    Icon: Info,
  },
};

export default function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());

  const dismiss = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer) {
      clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const addToast = useCallback(
    (variant: ToastVariant, message: string) => {
      const id =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2, 9)}`;

      setToasts((prev) => [...prev, { id, variant, message }]);
    },
    []
  );

useEffect(() => {
  const timers = timersRef.current;

  for (const item of toasts) {
    if (!timers.has(item.id)) {
      const timer = setTimeout(() => {
        timers.delete(item.id);
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, AUTO_DISMISS_MS);

      timers.set(item.id, timer);
    }
  }
}, [toasts]);

useEffect(() => {
  const timers = timersRef.current;

  return () => {
    timers.forEach((timer) => clearTimeout(timer));
    timers.clear();
  };
}, []);

  const value = useMemo<ToastContextValue>(
    () => ({
      success: (message: string) => addToast("success", message),
      error: (message: string) => addToast("error", message),
      info: (message: string) => addToast("info", message),
    }),
    [addToast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {toasts.length > 0 && (
        <div
          aria-label="Notifications"
          className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-full max-w-sm flex-col gap-2.5 sm:right-6 sm:bottom-6"
        >
          {toasts.map((item) => {
            const { border, iconColor, Icon } = VARIANT_STYLES[item.variant];
            const isError = item.variant === "error";

            return (
              <div
                key={item.id}
                role={isError ? "alert" : "status"}
                aria-live={isError ? undefined : "polite"}
                className={`pointer-events-auto flex items-start gap-3 rounded-2xl border ${border} bg-gradient-secondary/95 px-4 py-3 text-sm text-white shadow-2xl backdrop-blur-xl`}
              >
                <Icon
                  className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`}
                  aria-hidden="true"
                />
                <p className="flex-1 leading-relaxed text-white/95">
                  {item.message}
                </p>
                <button
                  type="button"
                  onClick={() => dismiss(item.id)}
                  aria-label="Dismiss notification"
                  className="rounded-lg p-1 text-white/60 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </ToastContext.Provider>
  );
}
