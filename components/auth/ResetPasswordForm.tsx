"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Lock, Mail, Send } from "lucide-react";
import { Input } from "@/components/ui/input";
import { createClient } from "@/lib/supabase";
import { requestPasswordReset, updatePassword } from "@/services/auth.service";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strongPasswordRegex = /^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

function validateEmail(email: string): string | undefined {
    const value = email.trim();

    if (!value) {
        return "Email address is required.";
    }

    if (!emailRegex.test(value)) {
        return "Please enter a valid email address.";
    }

    return undefined;
}

function validatePassword(password: string): string | undefined {
    if (!password) {
        return "Password is required.";
    }

    if (password.length < 8) {
        return "Password must be at least 8 characters.";
    }

    if (!strongPasswordRegex.test(password)) {
        return "Password must include at least one number and one special character.";
    }

    return undefined;
}

function validateConfirmPassword(
    password: string,
    confirmPassword: string
): string | undefined {
    if (!confirmPassword) {
        return "Please confirm your password.";
    }

    if (confirmPassword !== password) {
        return "Passwords do not match.";
    }

    return undefined;
}

function ResetPasswordFormContent() {
    const router = useRouter();
    const searchParams = useSearchParams();

    const [isRecoveryEvent, setIsRecoveryEvent] = useState(false);
    const isRecoveryMode =
        searchParams.get("recovery") === "1" || isRecoveryEvent;

    // Request reset state
    const [email, setEmail] = useState("");
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [touched, setTouched] = useState(false);

    // Set new password state
    const [newPassword, setNewPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [showNewPassword, setShowNewPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [passwordTouched, setPasswordTouched] = useState({
        newPassword: false,
        confirmPassword: false,
    });
    const [passwordSubmitAttempted, setPasswordSubmitAttempted] =
        useState(false);

    // Shared submission/feedback state
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [successMessage, setSuccessMessage] = useState("");
    const [errorMessage, setErrorMessage] = useState("");

    useEffect(() => {
        const supabase = createClient();
        const {
            data: { subscription },
        } = supabase.auth.onAuthStateChange((event) => {
            if (event === "PASSWORD_RECOVERY") {
                setIsRecoveryEvent(true);
            }
        });

        return () => {
            subscription.unsubscribe();
        };
    }, []);

    const emailError = useMemo(() => validateEmail(email), [email]);
    const isEmailValid = !emailError;
    const shouldShowEmailError = touched || submitAttempted;

    const newPasswordError = useMemo(
        () => validatePassword(newPassword),
        [newPassword]
    );
    const confirmPasswordError = useMemo(
        () => validateConfirmPassword(newPassword, confirmPassword),
        [newPassword, confirmPassword]
    );
    const isPasswordFormValid = !newPasswordError && !confirmPasswordError;

    const shouldShowNewPasswordError =
        passwordTouched.newPassword || passwordSubmitAttempted;
    const shouldShowConfirmPasswordError =
        passwordTouched.confirmPassword || passwordSubmitAttempted;

    const handleRequestReset = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        setSubmitAttempted(true);
        setSuccessMessage("");
        setErrorMessage("");

        if (emailError || isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        try {
            const redirectTo = `${window.location.origin}/auth/confirm?next=${encodeURIComponent(
                "/reset-password?recovery=1"
            )}`;
            const result = await requestPasswordReset(email.trim(), redirectTo);

            if (result.error) {
                setErrorMessage(result.error.message);
                return;
            }

            setSuccessMessage(
                "Reset link sent successfully. Please check your email."
            );
        } catch {
            setErrorMessage("Something went wrong. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdatePassword = async (
        event: React.FormEvent<HTMLFormElement>
    ) => {
        event.preventDefault();
        setPasswordSubmitAttempted(true);
        setSuccessMessage("");
        setErrorMessage("");

        if (!isPasswordFormValid || isSubmitting) {
            return;
        }

        setIsSubmitting(true);
        try {
            const result = await updatePassword(newPassword);

            if (result.error) {
                setErrorMessage(result.error.message);
                return;
            }

            setSuccessMessage(
                "Password updated successfully. Redirecting to login..."
            );
            router.push("/login");
        } catch {
            setErrorMessage("Something went wrong. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    if (isRecoveryMode) {
        return (
            <div className="rounded-3xl border border-white/30 bg-white/5 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
                <form
                    onSubmit={handleUpdatePassword}
                    noValidate
                    className="space-y-4"
                >
                    <div>
                        <label htmlFor="newPassword" className="sr-only">
                            New Password
                        </label>
                        <Input
                            id="newPassword"
                            name="newPassword"
                            type={showNewPassword ? "text" : "password"}
                            value={newPassword}
                            onChange={(event) => {
                                setSuccessMessage("");
                                setErrorMessage("");
                                setNewPassword(event.target.value);
                            }}
                            onBlur={() =>
                                setPasswordTouched((prev) => ({
                                    ...prev,
                                    newPassword: true,
                                }))
                            }
                            placeholder="Enter new password"
                            autoComplete="new-password"
                            aria-invalid={Boolean(
                                shouldShowNewPasswordError && newPasswordError
                            )}
                            startIcon={<Lock className="h-5 w-5" />}
                            endIcon={
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowNewPassword((prev) => !prev)
                                    }
                                    aria-label={
                                        showNewPassword
                                            ? "Hide new password"
                                            : "Show new password"
                                    }
                                    className="text-slate-300 transition hover:text-white"
                                >
                                    {showNewPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            }
                            className="mt-2"
                        />
                        {shouldShowNewPasswordError && newPasswordError && (
                            <p className="mt-1.5 text-sm text-red-400">
                                {newPasswordError}
                            </p>
                        )}
                    </div>

                    <div>
                        <label htmlFor="confirmPassword" className="sr-only">
                            Confirm New Password
                        </label>
                        <Input
                            id="confirmPassword"
                            name="confirmPassword"
                            type={showConfirmPassword ? "text" : "password"}
                            value={confirmPassword}
                            onChange={(event) => {
                                setSuccessMessage("");
                                setErrorMessage("");
                                setConfirmPassword(event.target.value);
                            }}
                            onBlur={() =>
                                setPasswordTouched((prev) => ({
                                    ...prev,
                                    confirmPassword: true,
                                }))
                            }
                            placeholder="Confirm new password"
                            autoComplete="new-password"
                            aria-invalid={Boolean(
                                shouldShowConfirmPasswordError &&
                                    confirmPasswordError
                            )}
                            startIcon={<Lock className="h-5 w-5" />}
                            endIcon={
                                <button
                                    type="button"
                                    onClick={() =>
                                        setShowConfirmPassword((prev) => !prev)
                                    }
                                    aria-label={
                                        showConfirmPassword
                                            ? "Hide confirm password"
                                            : "Show confirm password"
                                    }
                                    className="text-slate-300 transition hover:text-white"
                                >
                                    {showConfirmPassword ? (
                                        <EyeOff className="h-5 w-5" />
                                    ) : (
                                        <Eye className="h-5 w-5" />
                                    )}
                                </button>
                            }
                            className="mt-2"
                        />
                        {shouldShowConfirmPasswordError &&
                            confirmPasswordError && (
                                <p className="mt-1.5 text-sm text-red-400">
                                    {confirmPasswordError}
                                </p>
                            )}
                    </div>

                    <button
                        type="submit"
                        disabled={!isPasswordFormValid || isSubmitting}
                        className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-yellow-cta px-6 text-base font-bold text-slate-900 shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-65"
                    >
                        <Lock className="h-5 w-5" />
                        {isSubmitting ? "Updating..." : "Update Password"}
                    </button>

                    {errorMessage && (
                        <p className="mt-3 text-center text-sm text-red-400">
                            {errorMessage}
                        </p>
                    )}

                    {successMessage && (
                        <p className="mt-3 text-center text-sm text-emerald-300">
                            {successMessage}
                        </p>
                    )}
                </form>
            </div>
        );
    }

    return (
        <div className="rounded-3xl border border-white/30 bg-white/5 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
            <form
                onSubmit={handleRequestReset}
                noValidate
                className="space-y-4"
            >
                <div>
                    <label htmlFor="email" className="sr-only">
                        Email Address
                    </label>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        value={email}
                        onChange={(event) => {
                            setSuccessMessage("");
                            setErrorMessage("");
                            setEmail(event.target.value);
                        }}
                        onBlur={() => setTouched(true)}
                        placeholder="Enter your email address"
                        autoComplete="email"
                        aria-invalid={Boolean(shouldShowEmailError && emailError)}
                        startIcon={<Mail className="h-5 w-5" />}
                        className="mt-2"
                    />
                    {shouldShowEmailError && emailError && (
                        <p className="mt-1.5 text-sm text-red-400">
                            {emailError}
                        </p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={!isEmailValid || isSubmitting}
                    className="inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-yellow-cta px-6 text-base font-bold text-slate-900 shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-65"
                >
                    <Send className="h-5 w-5" />
                    {isSubmitting ? "Sending..." : "Send Reset Link"}
                </button>

                {errorMessage && (
                    <p className="mt-3 text-center text-sm text-red-400">
                        {errorMessage}
                    </p>
                )}

                {successMessage && (
                    <p className="mt-3 text-center text-sm text-emerald-300">
                        {successMessage}
                    </p>
                )}
            </form>
        </div>
    );
}

export default function ResetPasswordForm() {
    return (
        <Suspense fallback={null}>
            <ResetPasswordFormContent />
        </Suspense>
    );
}
