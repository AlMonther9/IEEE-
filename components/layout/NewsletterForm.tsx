"use client";

import { useEffect, useState, type FormEvent } from "react";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { subscribeToNewsletter } from "@/services/newsletter.service";

const SUCCESS_AUTO_DISMISS_MS = 6000;

function isDuplicateSubscriptionError(
    code?: string | null,
    message?: string | null
): boolean {
    return (
        code === "23505" ||
        Boolean(
            message &&
                /duplicate key|unique constraint|already exists/i.test(message)
        )
    );
}

function getFriendlyNewsletterError(message?: string | null): string {
    if (!message) {
        return "We couldn't complete your subscription right now. Please try again.";
    }
    if (/network|fetch/i.test(message)) {
        return "Connection issue. Please check your internet and try again.";
    }
    if (/invalid|email/i.test(message)) {
        return "Please enter a valid email address.";
    }
    return "We couldn't complete your subscription right now. Please try again.";
}

export function NewsletterForm() {
    const [email, setEmail] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<{
        type: "success" | "error";
        message: string;
    } | null>(null);

    useEffect(() => {
        if (feedback?.type !== "success") {
            return;
        }

        const timerId = window.setTimeout(() => {
            setFeedback(null);
        }, SUCCESS_AUTO_DISMISS_MS);

        return () => window.clearTimeout(timerId);
    }, [feedback]);

    async function handleSubmit(event: FormEvent<HTMLFormElement>) {
        event.preventDefault();
        const trimmed = email.trim();
        if (!trimmed || isSubmitting) return;

        setIsSubmitting(true);
        setFeedback(null);

        try {
            const result = await subscribeToNewsletter(trimmed);
            if (!result.error) {
                setEmail("");
                setFeedback({
                    type: "success",
                    message:
                        "You're subscribed! We'll keep you updated with upcoming IEEE SVU events, workshops, and news.",
                });
            } else if (
                isDuplicateSubscriptionError(
                    result.error.code,
                    result.error.message
                )
            ) {
                setEmail("");
                setFeedback({
                    type: "success",
                    message:
                        "You're already subscribed! Stay tuned for upcoming IEEE SVU events and news.",
                });
            } else {
                setFeedback({
                    type: "error",
                    message: getFriendlyNewsletterError(result.error.message),
                });
            }
        } catch {
            setFeedback({
                type: "error",
                message: "Something went wrong. Please try again in a moment.",
            });
        } finally {
            setIsSubmitting(false);
        }
    }

    return (
        <form
            aria-label="Newsletter Subscription"
            className="max-w-xs"
            onSubmit={handleSubmit}
        >
            <h3 className="text-xl sm:text-2xl font-semibold leading-tight mb-4 sm:mb-5">
                Stay Updated
            </h3>
            <p className="text-xs leading-relaxed text-white/85 mb-4">
                Subscribe to our newsletter for the latest news
                <br />
                and updates
            </p>
            <div className="w-full sm:max-w-sm">
                <input
                    id="footer-newsletter-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => {
                        setFeedback(null);
                        setEmail(e.target.value);
                    }}
                    placeholder="Enter your email"
                    aria-label="Email address for newsletter"
                    required
                    disabled={isSubmitting}
                    className="w-full h-10 sm:h-12 rounded-lg border border-primary-blue/30 bg-gradient-input px-4 sm:px-5 text-sm text-white placeholder:text-gray-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue disabled:opacity-60"
                />
                <button
                    type="submit"
                    disabled={isSubmitting}
                    className="mt-3 cursor-pointer h-10 sm:h-12 w-full rounded-lg bg-gradient-blue-cta text-sm font-medium hover:opacity-90 transition-opacity focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-gradient-secondary disabled:opacity-60 disabled:cursor-not-allowed"
                >
                    {isSubmitting ? "Subscribing..." : "Subscribe"}
                </button>
                {feedback && (
                    <div
                        role={feedback.type === "error" ? "alert" : "status"}
                        aria-live="polite"
                        className={`mt-3 flex items-start gap-2 rounded-xl border px-3.5 py-2.5 text-xs leading-relaxed ${
                            feedback.type === "success"
                                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                                : "border-red-400/40 bg-red-500/15 text-red-200"
                        }`}
                    >
                        {feedback.type === "success" ? (
                            <CheckCircle2
                                className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                                aria-hidden="true"
                            />
                        ) : (
                            <AlertCircle
                                className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                                aria-hidden="true"
                            />
                        )}
                        <span>{feedback.message}</span>
                    </div>
                )}
            </div>
        </form>
    );
}
