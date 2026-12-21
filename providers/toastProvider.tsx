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

export interface ToastInput {
  title: string;
  description?: string;
  variant?: ToastVariant;
  durationMs?: number;
}

interface ToastItem extends Required<Pick<ToastInput, "title" | "variant">> {
  id: string;
  description?: string;
  durationMs: number;
}

export interface ToastContextValue {
  toast: (input: ToastInput) => string;
  dismissToast: (id: string) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

const DEFAULT_DURATION_MS = 5000;

function announceForScreenReaders(text: string): void {
  if (typeof document === "undefined") return;
  const docWithNotify = document as Document & {
    ariaNotify?: (message: string, options?: { priority?: string }) => void;
  };
  if (typeof docWithNotify.ariaNotify === "function") {
    try {
      docWithNotify.ariaNotify(text, { priority: "normal" });
    } catch {
      // Fall back silently to the polite ARIA live region rendered below.
    }
  }
}

function ToastCard({
  item,
  onDismiss,
}: {
  item: ToastItem;
  onDismiss: (id: string) => void;
}) {
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused || item.durationMs <= 0) return;
    const timer = window.setTimeout(() => {
      onDismiss(item.id);
    }, item.durationMs);
    return () => window.clearTimeout(timer);
  }, [item.durationMs, item.id, onDismiss, paused]);

  const variantClasses: Record<ToastVariant, string> = {
    success:
      "border-[#86efac] bg-[#e9f9ef] text-[#0f592a] shadow-lg shadow-emerald-950/10",
    error:
      "border-[#fca5a5] bg-[#fef2f2] text-[#991b1b] shadow-lg shadow-red-950/10",
    info:
      "border-[#c7d2fe] bg-[#eef2ff] text-[#0917a9] shadow-lg shadow-indigo-950/10",
  };

  const Icon =
    item.variant === "success"
      ? CheckCircle2
      : item.variant === "error"
        ? AlertCircle
        : Info;

  return (
    <div
      className={`pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-[10px] border px-4 py-3 text-[13px] font-medium transition-opacity motion-reduce:transition-none ${variantClasses[item.variant]}`}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
    >
      <Icon className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="font-semibold leading-snug">{item.title}</p>
        {item.description && (
          <p className="mt-0.5 text-[12px] font-normal leading-snug opacity-90">
            {item.description}
          </p>
        )}
      </div>
      <button
        type="button"
        onClick={() => onDismiss(item.id)}
        aria-label="Dismiss notification"
        className="shrink-0 cursor-pointer rounded-md p-1 opacity-70 transition hover:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-current"
      >
        <X className="h-3.5 w-3.5" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [liveAnnouncement, setLiveAnnouncement] = useState("");
  const counterRef = useRef(0);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const toast = useCallback((input: ToastInput): string => {
    const id = `toast-${Date.now()}-${++counterRef.current}`;
    const item: ToastItem = {
      id,
      title: input.title,
      description: input.description,
      variant: input.variant ?? "info",
      durationMs: input.durationMs ?? DEFAULT_DURATION_MS,
    };

    setToasts((prev) => [...prev.slice(-3), item]);
    const announcement = input.description
      ? `${input.title}. ${input.description}`
      : input.title;
    setLiveAnnouncement(announcement);
    announceForScreenReaders(announcement);

    return id;
  }, []);

  const value = useMemo<ToastContextValue>(
    () => ({ toast, dismissToast }),
    [dismissToast, toast]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div
        role="region"
        aria-label="Notifications"
        className="pointer-events-none fixed right-4 bottom-4 z-50 flex w-[calc(100vw-2rem)] max-w-sm flex-col gap-2 sm:right-6 sm:bottom-6"
      >
        {toasts.map((item) => (
          <ToastCard key={item.id} item={item} onDismiss={dismissToast} />
        ))}
      </div>
      <div className="sr-only" aria-live="polite" aria-atomic="true">
        {liveAnnouncement}
      </div>
    </ToastContext.Provider>
  );
}

export default ToastProvider;

