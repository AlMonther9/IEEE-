import type { ServiceError } from "./service-utils";

const DUPLICATE_BY_CONTEXT: Record<string, string> = {
  registration: "You are already registered for this event.",
  event_registration: "You are already registered for this event.",
  subscription: "This email is already subscribed to our newsletter.",
  newsletter: "This email is already subscribed to our newsletter.",
};

function getDuplicateMessage(context?: string): string {
  const normalizedContext = context?.trim().toLowerCase();
  if (normalizedContext && DUPLICATE_BY_CONTEXT[normalizedContext]) {
    return DUPLICATE_BY_CONTEXT[normalizedContext];
  }
  return "This record already exists.";
}

/**
 * Maps a normalized `ServiceError` (Auth, PostgREST, Storage, or network)
 * into a safe, user-friendly message without exposing internal details.
 */
export function getFriendlyErrorMessage(
  error: ServiceError,
  context?: string
): string {
  const code = error.code?.trim().toLowerCase() ?? "";
  const message = error.message?.trim().toLowerCase() ?? "";
  const status = error.status;

  // Rate limiting
  if (
    status === 429 ||
    code === "over_email_send_rate_limit" ||
    code === "over_request_rate_limit" ||
    message.includes("rate limit") ||
    message.includes("too many requests")
  ) {
    return "Too many requests. Please wait a minute and try again.";
  }

  // Auth errors
  if (
    code === "invalid_credentials" ||
    message.includes("invalid login credentials")
  ) {
    return "Incorrect email or password. Please double-check and try again.";
  }

  if (
    code === "email_not_confirmed" ||
    message.includes("email not confirmed")
  ) {
    return "Please verify your email first—check your inbox (and spam folder).";
  }

  if (
    code === "user_already_exists" ||
    message.includes("user already registered") ||
    message.includes("already been registered")
  ) {
    return "An account with this email already exists. Try signing in instead.";
  }

  // Domain / business logic errors
  if (message.includes("event is full")) {
    return "Sorry, this event has reached full capacity.";
  }

  // PostgreSQL error codes
  if (code === "23505" || message.includes("duplicate key value")) {
    return getDuplicateMessage(context);
  }

  if (
    code === "42501" ||
    message.includes("row-level security") ||
    message.includes("permission denied")
  ) {
    return "You don't have permission to perform this action.";
  }

  // Network errors
  if (
    message.includes("failed to fetch") ||
    message.includes("networkerror") ||
    message.includes("network request failed") ||
    message.includes("load failed")
  ) {
    return "Network error. Please check your internet connection and try again.";
  }

  // Storage errors
  if (
    message.includes("bucket not found") ||
    message.includes("object not found") ||
    message.includes("payload too large") ||
    message.includes("mime type") ||
    message.includes("storage")
  ) {
    return "Unable to process the file right now. Please check the file and try again.";
  }

  return "Something went wrong. Please try again.";
}
