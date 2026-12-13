"use client";

import { useState, type FormEvent } from "react";
import { subscribeToNewsletter } from "@/services/newsletter.service";

export function NewsletterForm() {
    const [email, setEmail] = useState("");
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [feedback, setFeedback] = useState<{
        type: "success" | "error";
        message: string;
    } | null>(null);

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
                    message: "Subscribed! Thanks for joining.",
                });
            } else {
                setFeedback({
                    type: "error",
                    message:
                        result.error.message ||
                        "Failed to subscribe. Please try again.",
                });
            }
        } catch {
            setFeedback({
                type: "error",
                message: "Something went wrong. Please try again.",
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
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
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
                    <p
                        role={feedback.type === "error" ? "alert" : "status"}
                        className={`mt-2 text-xs leading-relaxed ${
                            feedback.type === "success"
                                ? "text-emerald-400"
                                : "text-red-400"
                        }`}
                    >
                        {feedback.message}
                    </p>
                )}
            </div>
        </form>
    );
}
