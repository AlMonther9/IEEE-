import { useContext } from "react";
import { ToastContext, type ToastContextValue } from "@/providers/toastProvider";

/**
 * Returns `toast()` and `dismissToast()` helpers backed by `<ToastProvider>`.
 */
export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within a ToastProvider.");
  }
  return context;
}

