"use client";

import {
  useEffect,
  useId,
  useRef,
  type ButtonHTMLAttributes,
  type ReactNode,
} from "react";
import Link from "next/link";
import { ArrowLeft, X } from "lucide-react";
import type { AppRole } from "@/types/database.types";
import {
  SelectDropdown,
  type SelectDropdownProps,
  type SelectOption,
} from "@/components/ui/select";

export type { SelectOption };

/**
 * Light-and-Navy Admin Dashboard Select matching Figma node `11:6116`.
 */
export function AdminSelect(props: Omit<SelectDropdownProps, "tone">) {
  return <SelectDropdown tone="light" {...props} />;
}

export type AdminBadgeTone =
  | "primary"
  | "warning"
  | "success"
  | "neutral"
  | "danger";

export type AdminButtonVariant = "primary" | "secondary" | "danger" | "muted";

const BADGE_TONE_CLASSES: Record<AdminBadgeTone, string> = {
  primary: "bg-[#e7e9fe] text-[#0917a9]",
  warning: "bg-[#fffbeb] text-[#854315]",
  success: "bg-[#e9f9ef] text-[#0f592a]",
  neutral: "bg-[#f8fafc] text-[#595959]",
  danger: "bg-[#fef2f2] text-[#991b1b]",
};

const BUTTON_VARIANT_CLASSES: Record<AdminButtonVariant, string> = {
  primary:
    "bg-[#0917a9] text-white border border-transparent hover:bg-[#07128a]",
  secondary:
    "bg-white text-[#0917a9] border border-[#e2e8f0] hover:bg-[#f8fafc] hover:border-[#cbd5e1]",
  danger:
    "bg-[#7f1d1d] text-white border border-transparent hover:bg-[#691616]",
  muted:
    "bg-[#f8fafc] text-[#595959] border border-[#e2e8f0] cursor-not-allowed",
};

export function formatRoleLabel(role: AppRole | null | undefined): string {
  switch (role) {
    case "super_admin":
      return "Super Admin";
    case "admin":
      return "Admin";
    case "hr":
      return "HR / Staff";
    case "member":
      return "Branch Member";
    case "user":
    default:
      return "Registered User";
  }
}

export function getRoleBadgeTone(role: AppRole | null | undefined): AdminBadgeTone {
  switch (role) {
    case "super_admin":
    case "admin":
    case "hr":
      return "primary";
    case "member":
      return "success";
    case "user":
    default:
      return "neutral";
  }
}

export function AdminBadge({
  children,
  tone = "primary",
  className = "",
}: {
  children: ReactNode;
  tone?: AdminBadgeTone;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-[5px] px-[9px] py-[3px] text-[13px] font-medium leading-tight whitespace-nowrap ${BADGE_TONE_CLASSES[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function AdminButton({
  variant = "secondary",
  className = "",
  type = "button",
  disabled,
  children,
  ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: AdminButtonVariant;
}) {
  const effectiveVariant = disabled && variant === "muted" ? "muted" : variant;
  return (
    <button
      type={type}
      disabled={disabled}
      className={`inline-flex h-[34px] cursor-pointer items-center justify-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50 focus-visible:ring-offset-1 disabled:cursor-not-allowed disabled:opacity-60 ${BUTTON_VARIANT_CLASSES[effectiveVariant]} ${className}`}
      {...rest}
    >
      {children}
    </button>
  );
}

export function AdminLinkButton({
  href,
  variant = "secondary",
  className = "",
  children,
}: {
  href: string;
  variant?: Exclude<AdminButtonVariant, "muted">;
  className?: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={`inline-flex h-[34px] items-center justify-center gap-1.5 rounded-[6px] px-3 text-[13px] font-medium whitespace-nowrap transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50 focus-visible:ring-offset-1 ${BUTTON_VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </Link>
  );
}

export function AdminCard({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`rounded-[12px] border border-[#e2e8f0] bg-white ${className}`}
    >
      {children}
    </section>
  );
}

export function AdminPageHeader({
  title,
  subtitle,
  role,
  backHref,
  backLabel,
  badge,
  rightSlot,
}: {
  title: string;
  subtitle: string;
  role?: AppRole | null;
  backHref?: string;
  backLabel?: string;
  badge?: ReactNode;
  rightSlot?: ReactNode;
}) {
  return (
    <header className="flex flex-wrap items-center justify-between gap-4 rounded-[12px] border border-[#e2e8f0] bg-white px-5 py-[13px]">
      <div className="min-w-0 flex-1">
        {backHref && backLabel && (
          <Link
            href={backHref}
            className="mb-1.5 inline-flex items-center gap-1.5 text-[13px] font-medium text-[#0917a9] transition-colors hover:underline"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            {backLabel}
          </Link>
        )}
        <div className="flex flex-wrap items-center gap-2.5">
          <h1 className="text-[26px] font-bold leading-tight tracking-[-0.01em] text-[#010318] sm:text-[32px]">
            {title}
          </h1>
          {badge}
        </div>
        <p className="mt-0.5 text-[13px] font-medium text-[#595959]">
          {subtitle}
        </p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {rightSlot}
        {role && <AdminBadge tone="primary">{formatRoleLabel(role)}</AdminBadge>}
      </div>
    </header>
  );
}

export function AdminKpiCard({
  label,
  value,
  sublabel,
  href,
}: {
  label: string;
  value: number | string;
  sublabel: string;
  href?: string;
}) {
  const content = (
    <div className="flex h-full flex-col gap-0.5 rounded-[12px] border border-[#e2e8f0] bg-white px-[18px] py-[14px] transition-colors hover:border-[#cbd5e1]">
      <span className="text-[13px] font-medium text-[#595959]">{label}</span>
      <span className="text-[32px] font-bold leading-tight text-[#010318]">
        {value}
      </span>
      <span className="text-[13px] font-medium text-[#0917a9]">{sublabel}</span>
    </div>
  );

  if (href) {
    return (
      <Link
        href={href}
        className="block rounded-[12px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50"
      >
        {content}
      </Link>
    );
  }

  return content;
}

export interface AdminTabItem {
  id: string;
  label: string;
  count?: number;
}

export function AdminTabBar({
  tabs,
  activeTab,
  onChange,
  ariaLabel = "Workspace sections",
}: {
  tabs: AdminTabItem[];
  activeTab: string;
  onChange: (id: string) => void;
  ariaLabel?: string;
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="flex flex-wrap items-center gap-1.5 rounded-[12px] border border-[#e2e8f0] bg-white px-3 py-2"
    >
      {tabs.map((tab) => {
        const isActive = tab.id === activeTab;
        return (
          <button
            key={tab.id}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(tab.id)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50 ${
              isActive
                ? "bg-[#e7e9fe] font-semibold text-[#0917a9]"
                : "text-[#595959] hover:bg-[#f8fafc] hover:text-[#010318]"
            }`}
          >
            <span>{tab.label}</span>
            {typeof tab.count === "number" && (
              <span
                className={`rounded-full px-1.5 py-0.5 text-[11px] leading-none ${
                  isActive
                    ? "bg-[#0917a9]/10 text-[#0917a9]"
                    : "bg-[#f1f5f9] text-[#595959]"
                }`}
              >
                {tab.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function AdminTableContainer({
  ariaLabel,
  children,
  className = "",
}: {
  ariaLabel: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      role="region"
      tabIndex={0}
      aria-label={ariaLabel}
      className={`overflow-x-auto rounded-[8px] border border-[#e2e8f0] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/40 ${className}`}
    >
      {children}
    </div>
  );
}

export function AdminEmptyState({
  title,
  description,
  action,
}: {
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[10px] border border-dashed border-[#cbd5e1] bg-[#f8fafc] px-6 py-10 text-center">
      <p className="text-[15px] font-semibold text-[#010318]">{title}</p>
      <p className="mt-1 max-w-md text-[13px] font-medium text-[#595959]">
        {description}
      </p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

/**
 * Native modal `<dialog>` following Modern Web Guidance:
 * - Uses `showModal()` for inert background, top-layer stacking, focus trapping, and Escape handling
 * - Omits redundant `role="dialog"` / `aria-modal`
 * - Uses `closedby="any"` with pointerdown/pointerup outside-click fallback for Safari
 * - Resets `returnValue` on close
 */
export function AdminModal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  maxWidthClass = "max-w-lg",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children?: ReactNode;
  footer?: ReactNode;
  maxWidthClass?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = "";
    }
    onClose();
  };

  const isOutsideDialog = (
    event: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement
  ) => {
    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest("[data-radix-popper-content-wrapper]")) {
      return false;
    }
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    pressedOutsideRef.current = isOutsideDialog(event, dialog);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pressedOutsideRef.current && isOutsideDialog(event, dialog)) {
      dialog.close();
    }
    pressedOutsideRef.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={description ? descId : undefined}
      onClose={handleClose}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: "any" } as Record<string, string>)}
      className={`m-auto w-[calc(100vw-2rem)] ${maxWidthClass} overflow-visible rounded-[12px] border border-[#e2e8f0] bg-white p-0 text-[#010318] shadow-2xl backdrop:bg-[#010318]/55 backdrop:backdrop-blur-[2px]`}
    >
      <div className="overflow-hidden rounded-[12px]">
      <div className="flex items-start justify-between gap-4 border-b border-[#e2e8f0] px-5 py-4">
        <div className="min-w-0">
          <h1
            id={titleId}
            className="text-[18px] font-bold leading-snug text-[#010318]"
          >
            {title}
          </h1>
          {description && (
            <p
              id={descId}
              className="mt-1 text-[13px] font-medium text-[#595959]"
            >
              {description}
            </p>
          )}
        </div>
        <button
          type="button"
          onClick={() => dialogRef.current?.close()}
          aria-label="Close dialog"
          className="shrink-0 cursor-pointer rounded-md p-1 text-[#595959] transition-colors hover:bg-[#f8fafc] hover:text-[#010318] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0917a9]/50"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
      {children && <div className="max-h-[70vh] overflow-y-auto px-5 py-4">{children}</div>}
      {footer && (
        <div className="flex flex-wrap items-center justify-end gap-2 border-t border-[#e2e8f0] bg-[#f8fafc] px-5 py-3">
          {footer}
        </div>
      )}
      </div>
    </dialog>
  );
}

/**
 * Confirmation modal built on top of `AdminModal`, keeping focus on Cancel by default
 * for destructive actions per accessibility guidelines.
 */
export function AdminConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  variant = "primary",
  isLoading = false,
  details,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: "primary" | "danger";
  isLoading?: boolean;
  details?: ReactNode;
}) {
  return (
    <AdminModal
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      maxWidthClass="max-w-md"
      footer={
        <>
          <AdminButton
            variant="secondary"
            onClick={onClose}
            disabled={isLoading}
            autoFocus={variant === "danger"}
          >
            {cancelLabel}
          </AdminButton>
          <AdminButton
            variant={variant}
            onClick={onConfirm}
            disabled={isLoading}
          >
            {isLoading ? "Processing..." : confirmLabel}
          </AdminButton>
        </>
      }
    >
      {details}
    </AdminModal>
  );
}

