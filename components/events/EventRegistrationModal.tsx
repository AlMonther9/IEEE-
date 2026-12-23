"use client";

import { useEffect, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { AlertCircle, Award, CreditCard, Phone, X } from "lucide-react";
import {
  EGYPT_PHONE_ERROR_MESSAGE,
  isValidEgyptPhone,
  normalizeEgyptPhone,
  sanitizeEgyptPhoneInput,
} from "@/lib/validation/phone";

export interface EventRegistrationFormValues {
  phone: string;
  nationalId: string;
  certificateName: string;
}

interface EventRegistrationModalProps {
  open: boolean;
  eventTitle: string;
  existingPhone: string | null;
  defaultCertificateName: string;
  isSubmitting: boolean;
  submitError: string;
  onClose: () => void;
  onSubmit: (values: EventRegistrationFormValues) => void;
}

const NATIONAL_ID_REGEX = /^\d{14}$/;

export default function EventRegistrationModal({
  open,
  eventTitle,
  existingPhone,
  defaultCertificateName,
  isSubmitting,
  submitError,
  onClose,
  onSubmit,
}: EventRegistrationModalProps) {
  const needsPhone = !existingPhone?.trim() || !isValidEgyptPhone(existingPhone);

  const [phone, setPhone] = useState(
    existingPhone ? sanitizeEgyptPhoneInput(existingPhone) : ""
  );
  const [nationalId, setNationalId] = useState("");
  const [certificateName, setCertificateName] = useState(
    defaultCertificateName.trim()
  );
  const [fieldErrors, setFieldErrors] = useState<{
    phone?: string;
    nationalId?: string;
    certificateName?: string;
  }>({});

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [open, isSubmitting, onClose]);

  if (!open || typeof document === "undefined") return null;

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (isSubmitting) return;

    const rawPhone = needsPhone ? phone : existingPhone ?? "";
    const cleanPhone = normalizeEgyptPhone(rawPhone);
    const cleanNationalId = nationalId.replace(/[\s-]+/g, "").trim();
    const cleanCertName = certificateName.trim();

    const nextErrors: {
      phone?: string;
      nationalId?: string;
      certificateName?: string;
    } = {};

    if (needsPhone) {
      if (!cleanPhone) {
        nextErrors.phone = "Phone number is required.";
      } else if (!isValidEgyptPhone(cleanPhone)) {
        nextErrors.phone = EGYPT_PHONE_ERROR_MESSAGE;
      }
    }

    if (!cleanNationalId) {
      nextErrors.nationalId = "National ID is required.";
    } else if (!NATIONAL_ID_REGEX.test(cleanNationalId)) {
      nextErrors.nationalId = "National ID must be exactly 14 digits.";
    }

    if (!cleanCertName) {
      nextErrors.certificateName = "Preferred certificate name is required.";
    } else if (cleanCertName.length < 3) {
      nextErrors.certificateName =
        "Certificate name must be at least 3 characters.";
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    onSubmit({
      phone: cleanPhone,
      nationalId: cleanNationalId,
      certificateName: cleanCertName,
    });
  };

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="event-registration-modal-title"
      className="fixed inset-0 z-[100] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      onClick={() => {
        if (!isSubmitting) onClose();
      }}
    >
      <div
        className="relative max-h-[92vh] w-full overflow-y-auto rounded-t-3xl border border-white/15 bg-[#060f28]/95 p-5 text-white shadow-[0_24px_80px_rgba(2,4,10,0.8)] backdrop-blur-2xl sm:max-w-lg sm:rounded-2xl sm:p-7"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top accent hairline */}
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-primary-blue via-blue-400 to-primary-yellow"
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="inline-flex items-center gap-2 text-[11px] font-semibold uppercase tracking-[0.16em] text-blue-300">
              <span className="h-px w-5 bg-primary-blue" aria-hidden="true" />
              Event Registration
            </p>
            <h2
              id="event-registration-modal-title"
              className="mt-1.5 text-xl font-bold leading-snug text-white sm:text-2xl"
            >
              Complete Your Registration
            </h2>
            <p className="mt-1 truncate text-xs text-white/60 sm:text-sm">
              {eventTitle}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSubmitting}
            aria-label="Close registration modal"
            className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/75 transition hover:border-white/30 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue disabled:opacity-50"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
          {needsPhone && (
            <div>
              <label
                htmlFor="reg-phone"
                className="mb-1.5 block text-xs font-semibold text-white/85 sm:text-sm"
              >
                Phone Number <span className="text-primary-yellow">*</span>
              </label>
              <div className="relative">
                <Phone
                  className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-300/75"
                  aria-hidden="true"
                />
                <input
                  id="reg-phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  maxLength={11}
                  autoComplete="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(sanitizeEgyptPhoneInput(e.target.value));
                    setFieldErrors((prev) => ({ ...prev, phone: undefined }));
                  }}
                  placeholder="01012345678"
                  disabled={isSubmitting}
                  aria-invalid={Boolean(fieldErrors.phone)}
                  className="h-12 w-full rounded-xl border border-white/15 bg-white/[0.05] pl-10 pr-4 text-sm tracking-wide text-white placeholder:tracking-normal placeholder:text-white/35 outline-none transition focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/35 disabled:opacity-60"
                />
              </div>
              {fieldErrors.phone ? (
                <p className="mt-1.5 text-xs text-red-300">{fieldErrors.phone}</p>
              ) : (
                <p className="mt-1.5 text-[11px] text-white/45">
                  Saved to your profile so you won&apos;t need to re-enter it for future events.
                </p>
              )}
            </div>
          )}

          <div>
            <label
              htmlFor="reg-national-id"
              className="mb-1.5 block text-xs font-semibold text-white/85 sm:text-sm"
            >
              National ID <span className="text-primary-yellow">*</span>
            </label>
            <div className="relative">
              <CreditCard
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-300/75"
                aria-hidden="true"
              />
              <input
                id="reg-national-id"
                name="nationalId"
                type="text"
                inputMode="numeric"
                maxLength={14}
                value={nationalId}
                onChange={(e) => {
                  const digitsOnly = e.target.value.replace(/\D/g, "").slice(0, 14);
                  setNationalId(digitsOnly);
                  setFieldErrors((prev) => ({ ...prev, nationalId: undefined }));
                }}
                placeholder="14-digit National ID"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.nationalId)}
                className="h-12 w-full rounded-xl border border-white/15 bg-white/[0.05] pl-10 pr-4 text-sm tracking-wider text-white placeholder:tracking-normal placeholder:text-white/35 outline-none transition focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/35 disabled:opacity-60"
              />
            </div>
            {fieldErrors.nationalId ? (
              <p className="mt-1.5 text-xs text-red-300">
                {fieldErrors.nationalId}
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-white/45">
                Used for campus gate access &amp; attendance verification.
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="reg-cert-name"
              className="mb-1.5 block text-xs font-semibold text-white/85 sm:text-sm"
            >
              Preferred Name on Certificate{" "}
              <span className="text-primary-yellow">*</span>
            </label>
            <div className="relative">
              <Award
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-blue-300/75"
                aria-hidden="true"
              />
              <input
                id="reg-cert-name"
                name="certificateName"
                type="text"
                autoComplete="name"
                value={certificateName}
                onChange={(e) => {
                  setCertificateName(e.target.value);
                  setFieldErrors((prev) => ({
                    ...prev,
                    certificateName: undefined,
                  }));
                }}
                placeholder="Full name as you want it printed"
                disabled={isSubmitting}
                aria-invalid={Boolean(fieldErrors.certificateName)}
                className="h-12 w-full rounded-xl border border-white/15 bg-white/[0.05] pl-10 pr-4 text-sm text-white placeholder:text-white/35 outline-none transition focus:border-primary-blue focus:ring-2 focus:ring-primary-blue/35 disabled:opacity-60"
              />
            </div>
            {fieldErrors.certificateName ? (
              <p className="mt-1.5 text-xs text-red-300">
                {fieldErrors.certificateName}
              </p>
            ) : (
              <p className="mt-1.5 text-[11px] text-white/45">
                This exact spelling will appear on your attendance certificate.
              </p>
            )}
          </div>

          {submitError && (
            <div
              role="alert"
              className="flex items-start gap-2.5 rounded-xl border border-red-400/40 bg-red-500/15 px-3.5 py-2.5 text-xs leading-relaxed text-red-200 sm:text-sm"
            >
              <AlertCircle
                className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                aria-hidden="true"
              />
              <span>{submitError}</span>
            </div>
          )}

          <div className="flex flex-col-reverse gap-2.5 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="min-h-[46px] cursor-pointer rounded-xl border border-white/15 bg-white/[0.04] px-5 py-2.5 text-sm font-medium text-white/80 transition hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="min-h-[46px] cursor-pointer rounded-xl bg-gradient-yellow-cta px-6 py-2.5 text-sm font-semibold text-black shadow-lg shadow-primary-yellow/15 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting ? "Registering..." : "Confirm Registration"}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
}

