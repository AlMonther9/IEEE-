"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
    AlertCircle,
    CheckCircle2,
    Eye,
    EyeOff,
    LogIn,
    Lock,
    Mail,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { useAuth } from "@/hooks/useAuth";
import { signIn } from "@/services/auth.service";

type LoginValues = {
    email: string;
    password: string;
    rememberMe: boolean;
};

type LoginErrors = Partial<Record<"email" | "password", string>>;

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateLogin(values: LoginValues): LoginErrors {
    const errors: LoginErrors = {};

    if (!values.email.trim()) {
        errors.email = "Email address is required.";
    } else if (!emailRegex.test(values.email.trim())) {
        errors.email = "Please enter a valid email address.";
    }

    if (!values.password) {
        errors.password = "Password is required.";
    }

    return errors;
}

function getSafeNextUrl(): string {
    const rawNext = new URLSearchParams(window.location.search).get("next");
    if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
        return "/";
    }

    const nextUrl = new URL(rawNext, window.location.origin);
    if (nextUrl.origin !== window.location.origin) {
        return "/";
    }

    return `${nextUrl.pathname}${nextUrl.search}${nextUrl.hash}`;
}

function getFriendlyLoginError(message?: string | null): string {
    if (!message) {
        return "Unable to sign in right now. Please try again.";
    }
    if (/invalid login credentials/i.test(message)) {
        return "Incorrect email or password. Please check your details and try again.";
    }
    if (/email not confirmed/i.test(message)) {
        return "Your email hasn't been verified yet. Please check your inbox (and spam folder) for the confirmation link.";
    }
    if (/too many requests|rate limit/i.test(message)) {
        return "Too many sign-in attempts. Please wait a minute and try again.";
    }
    if (/network|fetch/i.test(message)) {
        return "Connection issue. Please check your internet connection and try again.";
    }
    return message;
}

function AuthStatusBanner({ hidden }: { hidden: boolean }) {
    const searchParams = useSearchParams();

    if (hidden) {
        return null;
    }

    if (searchParams.get("error") === "confirmation_failed") {
        return (
            <div
                role="alert"
                className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm leading-relaxed text-red-200"
            >
                <AlertCircle
                    className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                    aria-hidden="true"
                />
                <span>
                    That confirmation link expired or is invalid. Try signing in if your email is
                    already verified, or sign up again to request a new link.
                </span>
            </div>
        );
    }

    if (searchParams.get("verified") === "1") {
        return (
            <div
                role="status"
                className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-sm leading-relaxed text-emerald-200"
            >
                <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                />
                <span>Your email is verified! Sign in below to continue.</span>
            </div>
        );
    }

    if (searchParams.get("reset") === "1") {
        return (
            <div
                role="status"
                className="mt-3 flex items-start gap-2.5 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 py-3 text-sm leading-relaxed text-emerald-200"
            >
                <CheckCircle2
                    className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300"
                    aria-hidden="true"
                />
                <span>Your password has been updated! Sign in with your new password.</span>
            </div>
        );
    }

    return null;
}

export default function LoginForm() {
    const router = useRouter();
    const { user, isLoading: isAuthLoading } = useAuth();
    const [values, setValues] = useState<LoginValues>({
        email: "",
        password: "",
        rememberMe: false,
    });
    const [showPassword, setShowPassword] = useState(false);
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [touched, setTouched] = useState<Partial<Record<"email" | "password", boolean>>>({});
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [submitError, setSubmitError] = useState("");
    const isSubmittingRef = useRef(false);

    useEffect(() => {
        if (!isAuthLoading && user) {
            router.replace(getSafeNextUrl());
        }
    }, [isAuthLoading, router, user]);

    const errors = useMemo(() => validateLogin(values), [values]);
    const isValid = Object.keys(errors).length === 0;

    const shouldShowError = (field: "email" | "password") => touched[field] || submitAttempted;

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitAttempted(true);

        if (!isValid || isSubmittingRef.current || Boolean(user)) {
            return;
        }

        isSubmittingRef.current = true;
        setIsSubmitting(true);
        setSubmitError("");

        try {
            const { error } = await signIn({
                email: values.email,
                password: values.password,
            });

            if (error) {
                setSubmitError(getFriendlyLoginError(error.message));
                return;
            }

            router.push(getSafeNextUrl());
            router.refresh();
        } catch (error) {
            setSubmitError(
                getFriendlyLoginError(error instanceof Error ? error.message : null),
            );
        } finally {
            isSubmittingRef.current = false;
            setIsSubmitting(false);
        }
    };

    return (
        <div className="rounded-3xl border border-white/30 bg-white/5 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                    <label htmlFor="email" className="sr-only">
                        Email Address
                    </label>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        value={values.email}
                        onChange={(event) => {
                            setSubmitError("");
                            setValues((prev) => ({ ...prev, email: event.target.value }));
                        }}
                        onBlur={() => setTouched((prev) => ({ ...prev, email: true }))}
                        placeholder="Email address"
                        autoComplete="email"
                        aria-invalid={Boolean(shouldShowError("email") && errors.email)}
                        startIcon={<Mail className="h-5 w-5" />}
                        className="mt-2"
                    />
                    {shouldShowError("email") && errors.email && (
                        <p className="mt-1.5 text-sm text-red-400">{errors.email}</p>
                    )}
                </div>

                <div>
                    <label htmlFor="password" className="sr-only">
                        Password
                    </label>
                    <Input
                        id="password"
                        name="password"
                        type={showPassword ? "text" : "password"}
                        value={values.password}
                        onChange={(event) => {
                            setSubmitError("");
                            setValues((prev) => ({ ...prev, password: event.target.value }));
                        }}
                        onBlur={() => setTouched((prev) => ({ ...prev, password: true }))}
                        placeholder="Password"
                        autoComplete="current-password"
                        aria-invalid={Boolean(shouldShowError("password") && errors.password)}
                        startIcon={<Lock className="h-5 w-5" />}
                        endIcon={
                            <button
                                type="button"
                                onClick={() => setShowPassword((prev) => !prev)}
                                className="rounded-md p-1 text-primary-blue/80 transition hover:text-primary-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue/70"
                                aria-label={showPassword ? "Hide password" : "Show password"}
                            >
                                {showPassword ? (
                                    <EyeOff className="h-5 w-5" />
                                ) : (
                                    <Eye className="h-5 w-5" />
                                )}
                            </button>
                        }
                        className="mt-2"
                    />
                    {shouldShowError("password") && errors.password && (
                        <p className="mt-1.5 text-sm text-red-400">{errors.password}</p>
                    )}
                </div>

                <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center space-x-2">
                        <Checkbox
                            id="rememberMe"
                            checked={values.rememberMe}
                            onCheckedChange={(checked) =>
                                setValues((prev) => ({ ...prev, rememberMe: checked as boolean }))
                            }
                            className="h-5 w-5 cursor-pointer rounded border-2 border-slate-500 data-[state=checked]:bg-primary-yellow data-[state=checked]:border-primary-yellow data-[state=checked]:text-black focus-visible:ring-primary-yellow/50 focus-visible:ring-offset-2 focus-visible:ring-offset-[#080f25]"
                        />
                        <label
                            htmlFor="rememberMe"
                            className="cursor-pointer text-sm text-slate-300 transition hover:text-white"
                        >
                            Remember me
                        </label>
                    </div>

                    <Link
                        href="/reset-password"
                        className="text-sm text-sky-300 transition hover:text-sky-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-300"
                    >
                        Forgot password?
                    </Link>
                </div>

                <button
                    type="submit"
                    disabled={!isValid || isSubmitting || Boolean(user)}
                    className="mt-5 cursor-pointer inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-yellow-cta px-6 text-lg font-bold text-slate-900 shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-65"
                >
                    <LogIn className="h-5 w-5" />
                    {user ? "Redirecting..." : isSubmitting ? "Signing in..." : "Sign In"}
                </button>

                <Suspense fallback={null}>
                    <AuthStatusBanner hidden={Boolean(submitError)} />
                </Suspense>

                {submitError && (
                    <div
                        role="alert"
                        className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm leading-relaxed text-red-200"
                    >
                        <AlertCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                            aria-hidden="true"
                        />
                        <span>{submitError}</span>
                    </div>
                )}
            </form>
        </div>
    );
}
