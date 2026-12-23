/**
 * Egyptian mobile number validation & sanitization helpers.
 * Valid Egyptian mobile numbers are 11 local digits starting with:
 * - 010 (Vodafone)
 * - 011 (e& / Etisalat)
 * - 012 (Orange)
 * - 015 (WE)
 */

export const EGYPT_MOBILE_LOCAL_REGEX = /^01[0125]\d{8}$/;

export const EGYPT_PHONE_ERROR_MESSAGE =
  "Enter a valid Egyptian mobile number (11 digits starting with 010, 011, 012, or 015).";

/**
 * Normalizes a raw Egyptian mobile number (digits-only, `+20...`, `20...`, `0020...`,
 * or 10-digit `10...` without leading 0) into standard 11-digit `01XXXXXXXXX` form.
 */
export function normalizeEgyptPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");

  if (digits.startsWith("0020")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("20") && digits.length >= 12) {
    digits = digits.slice(2);
  }

  if (digits.length === 10 && /^1[0125]/.test(digits)) {
    digits = `0${digits}`;
  }

  return digits;
}

/**
 * Sanitizes live user input for a standard 11-digit Egyptian mobile input:
 * strips all non-numeric characters (no letters/symbols) and caps at 11 digits.
 */
export function sanitizeEgyptPhoneInput(raw: string): string {
  let digits = raw.replace(/\D/g, "");

  if (digits.startsWith("0020")) {
    digits = digits.slice(4);
    if (digits.length > 0 && !digits.startsWith("0")) {
      digits = `0${digits}`;
    }
  } else if (digits.startsWith("20") && digits.length > 10) {
    digits = digits.slice(2);
    if (digits.length > 0 && !digits.startsWith("0")) {
      digits = `0${digits}`;
    }
  }

  return digits.slice(0, 11);
}

/**
 * Sanitizes live user input for a `+20` prefixed Egyptian mobile input
 * (allows typing `10XXXXXXXX` or `010XXXXXXXX`, digits only, max 11 digits).
 */
export function sanitizeEgyptPhoneAfterCountryCode(raw: string): string {
  let digits = raw.replace(/\D/g, "");

  if (digits.startsWith("0020")) {
    digits = digits.slice(4);
  } else if (digits.startsWith("20") && digits.length > 10) {
    digits = digits.slice(2);
  }

  return digits.slice(0, 11);
}

/**
 * Validates that the input is a valid Egyptian mobile number
 * (11 local digits starting with 010, 011, 012, or 015).
 */
export function isValidEgyptPhone(raw: string): boolean {
  return EGYPT_MOBILE_LOCAL_REGEX.test(normalizeEgyptPhone(raw));
}

