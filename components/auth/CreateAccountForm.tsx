"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
    AlertCircle,
    BookOpen,
    Building2,
    CheckCircle2,
    Eye,
    EyeOff,
    Lock,
    Mail,
    MailCheck,
    RefreshCw,
    User,
    UserRoundPlus,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/hooks/useAuth";
import { resendConfirmationEmail, signUp } from "@/services/auth.service";

const RESEND_COOLDOWN_SECONDS = 60;

function getFriendlySignUpError(message?: string | null): string {
    if (!message) {
        return "Unable to create your account right now. Please try again.";
    }
    if (/already registered|already exists/i.test(message)) {
        return "An account with this email already exists. Try signing in instead.";
    }
    if (/too many requests|rate limit|security purposes|after \d+ seconds/i.test(message)) {
        return "Please wait a minute before requesting another email.";
    }
    if (/network|fetch/i.test(message)) {
        return "Connection issue. Please check your internet connection and try again.";
    }
    return message;
}

type FieldName =
    | "fullName"
    | "email"
    | "university"
    | "faculty"
    | "password"
    | "confirmPassword";

type FormValues = Record<FieldName, string>;
type FormErrors = Partial<Record<FieldName, string>>;

const initialValues: FormValues = {
    fullName: "",
    email: "",
    university: "",
    faculty: "",
    password: "",
    confirmPassword: "",
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const strongPasswordRegex = /^(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}$/;

function validateField(field: FieldName, values: FormValues): string | undefined {
    const value = values[field].trim();

    switch (field) {
        case "fullName":
            if (!value) {
                return "Full name is required.";
            }
            if (value.length < 3) {
                return "Full name must be at least 3 characters.";
            }
            return undefined;
        case "email":
            if (!value) {
                return "Email address is required.";
            }
            if (!emailRegex.test(value)) {
                return "Please enter a valid email address.";
            }
            return undefined;
        case "university":
            if (!value) {
                return "University is required.";
            }
            return undefined;
        case "faculty":
            if (!value) {
                return "Faculty / Department is required.";
            }
            return undefined;
        case "password":
            if (!values.password) {
                return "Password is required.";
            }
            if (values.password.length < 8) {
                return "Password must be at least 8 characters.";
            }
            if (!strongPasswordRegex.test(values.password)) {
                return "Password must include at least one number and one special character.";
            }
            return undefined;
        case "confirmPassword":
            if (!values.confirmPassword) {
                return "Please confirm your password.";
            }
            if (values.confirmPassword !== values.password) {
                return "Passwords do not match.";
            }
            return undefined;
        default:
            return undefined;
    }
}

function validateForm(values: FormValues): FormErrors {
    const fields: FieldName[] = [
        "fullName",
        "email",
        "university",
        "faculty",
        "password",
        "confirmPassword",
    ];

    return fields.reduce<FormErrors>((acc, field) => {
        const error = validateField(field, values);
        if (error) {
            acc[field] = error;
        }
        return acc;
    }, {});
}

export default function CreateAccountForm({
    nextUrl,
}: {
    nextUrl?: string;
} = {}) {
    const router = useRouter();
    const { user, isLoading: isAuthLoading } = useAuth();
    const postAuthPath =
        nextUrl && nextUrl.startsWith("/") && !nextUrl.startsWith("//")
            ? nextUrl
            : "/";
    const [values, setValues] = useState<FormValues>(initialValues);
    const [touched, setTouched] = useState<Partial<Record<FieldName, boolean>>>({});
    const [submitAttempted, setSubmitAttempted] = useState(false);
    const [showPassword, setShowPassword] = useState(false);
    const [showConfirmPassword, setShowConfirmPassword] = useState(false);
    const [errorMessage, setErrorMessage] = useState("");
    const [emailAlreadyExists, setEmailAlreadyExists] = useState(false);
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [pendingConfirmationEmail, setPendingConfirmationEmail] = useState("");
    const [isResending, setIsResending] = useState(false);
    const [resendCooldown, setResendCooldown] = useState(0);
    const [resendFeedback, setResendFeedback] = useState<{
        type: "success" | "error";
        message: string;
    } | null>(null);

    useEffect(() => {
        if (!isAuthLoading && user) {
            router.replace("/");
        }
    }, [isAuthLoading, router, user]);

    useEffect(() => {
        if (resendCooldown <= 0) {
            return;
        }
        const intervalId = window.setInterval(() => {
            setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
        }, 1000);
        return () => window.clearInterval(intervalId);
    }, [resendCooldown]);

    const validationErrors = useMemo(() => validateForm(values), [values]);
    const isFormValid = Object.keys(validationErrors).length === 0;

    const shouldShowError = (field: FieldName) => touched[field] || submitAttempted;

    const handleChange =
        (field: FieldName) => (event: React.ChangeEvent<HTMLInputElement>) => {
            const nextValue = event.target.value;
            setErrorMessage("");
            setEmailAlreadyExists(false);
            setResendFeedback(null);
            setValues((prev) => ({
                ...prev,
                [field]: nextValue,
            }));
        };

    const handleBlur = (field: FieldName) => () => {
        setTouched((prev) => ({
            ...prev,
            [field]: true,
        }));
    };

    const handleUseDifferentEmail = () => {
        setPendingConfirmationEmail("");
        setResendCooldown(0);
        setResendFeedback(null);
        setErrorMessage("");
        setSubmitAttempted(false);
        setValues((prev) => ({
            ...prev,
            password: "",
            confirmPassword: "",
        }));
    };

    const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setSubmitAttempted(true);
        setErrorMessage("");
        setEmailAlreadyExists(false);
        setResendFeedback(null);

        if (!isFormValid || isSubmitting || Boolean(user)) {
            return;
        }

        const trimmedEmail = values.email.trim();
        setIsSubmitting(true);

        try {
            const confirmNext =
                postAuthPath === "/" ? "/?verified=1" : postAuthPath;
            const emailRedirectTo = `${window.location.origin}/auth/confirm?next=${encodeURIComponent(
                confirmNext
            )}`;
            const result = await signUp({
                email: trimmedEmail,
                password: values.password,
                fullName: values.fullName.trim(),
                university: values.university.trim(),
                faculty: values.faculty.trim(),
                emailRedirectTo,
            });

            if (result.error) {
                const rawLower = result.error.message.toLowerCase();
                const isExistingEmail =
                    result.error.code === "user_already_exists" ||
                    rawLower.includes("already registered") ||
                    rawLower.includes("already exists") ||
                    rawLower.includes("already been registered");
                setEmailAlreadyExists(isExistingEmail);
                setErrorMessage(
                    isExistingEmail
                        ? "This email is already registered. Please sign in or reset your password."
                        : getFriendlySignUpError(result.error.message)
                );
                return;
            }

            if (result.data.session) {
                router.push(postAuthPath);
                router.refresh();
                return;
            }

            setPendingConfirmationEmail(trimmedEmail);
            setResendCooldown(RESEND_COOLDOWN_SECONDS);
        } catch {
            setErrorMessage("Something went wrong. Please try again.");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleResendConfirmation = async () => {
        if (!pendingConfirmationEmail || isResending || resendCooldown > 0) {
            return;
        }

        setIsResending(true);
        setResendFeedback(null);

        try {
            const confirmNext =
                postAuthPath === "/" ? "/?verified=1" : postAuthPath;
            const emailRedirectTo = `${window.location.origin}/auth/confirm?next=${encodeURIComponent(
                confirmNext
            )}`;
            const result = await resendConfirmationEmail(
                pendingConfirmationEmail,
                emailRedirectTo
            );

            if (result.error) {
                setResendFeedback({
                    type: "error",
                    message: getFriendlySignUpError(result.error.message),
                });
                return;
            }

            setResendCooldown(RESEND_COOLDOWN_SECONDS);
            setResendFeedback({
                type: "success",
                message:
                    "Confirmation email resent! Please check your inbox and spam folder.",
            });
        } catch {
            setResendFeedback({
                type: "error",
                message: "Failed to resend confirmation email. Please try again.",
            });
        } finally {
            setIsResending(false);
        }
    };

    if (pendingConfirmationEmail) {
        return (
            <div className="rounded-3xl border border-white/30 bg-white/5 p-6 text-center shadow-2xl backdrop-blur-xl sm:p-8">
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-emerald-400/35 bg-emerald-500/15 text-emerald-300">
                    <MailCheck className="h-7 w-7" aria-hidden="true" />
                </div>

                <h2 className="text-2xl font-bold text-white">Check Your Email</h2>
                <p className="mt-3 text-sm leading-relaxed text-slate-300">
                    We sent a verification link to{" "}
                    <span className="break-all font-semibold text-white">
                        {pendingConfirmationEmail}
                    </span>
                    . Open the link in your inbox (or spam folder) to activate your IEEE SVU
                    account.
                </p>

                <button
                    type="button"
                    onClick={handleResendConfirmation}
                    disabled={isResending || resendCooldown > 0}
                    className="mt-6 cursor-pointer inline-flex h-12 w-full items-center justify-center gap-2 rounded-2xl bg-gradient-yellow-cta px-6 text-sm font-bold text-slate-900 shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-65"
                >
                    <RefreshCw
                        className={`h-4 w-4 ${isResending ? "animate-spin" : ""}`}
                        aria-hidden="true"
                    />
                    {isResending
                        ? "Resending confirmation..."
                        : resendCooldown > 0
                          ? `Resend confirmation email (${resendCooldown}s)`
                          : "Resend confirmation email"}
                </button>

                {resendFeedback && (
                    <div
                        role={resendFeedback.type === "error" ? "alert" : "status"}
                        className={`mt-4 flex items-start gap-2.5 rounded-xl border px-4 py-3 text-left text-sm leading-relaxed ${
                            resendFeedback.type === "success"
                                ? "border-emerald-400/35 bg-emerald-500/15 text-emerald-200"
                                : "border-red-400/40 bg-red-500/15 text-red-200"
                        }`}
                    >
                        {resendFeedback.type === "success" ? (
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
                        <span>{resendFeedback.message}</span>
                    </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 border-t border-white/15 pt-5 text-sm">
                    <button
                        type="button"
                        onClick={handleUseDifferentEmail}
                        className="cursor-pointer font-medium text-slate-300 transition hover:text-white"
                    >
                        Use a different email
                    </button>
                    <span className="text-white/25" aria-hidden="true">
                        •
                    </span>
                    <Link
                        href="/login"
                        className="font-semibold text-primary-yellow transition hover:underline"
                    >
                        Go to Sign In
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="rounded-3xl border border-white/30 bg-white/5 p-6 shadow-2xl backdrop-blur-xl sm:p-8">
            <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div>
                    <label htmlFor="fullName" className="sr-only">
                        Full Name
                    </label>
                    <Input
                        id="fullName"
                        name="fullName"
                        type="text"
                        value={values.fullName}
                        onChange={handleChange("fullName")}
                        onBlur={handleBlur("fullName")}
                        placeholder="Full Name"
                        autoComplete="name"
                        aria-invalid={Boolean(shouldShowError("fullName") && validationErrors.fullName)}
                        startIcon={<User className="h-5 w-5" />}
                        className="mt-2"
                    />
                    {shouldShowError("fullName") && validationErrors.fullName && (
                        <p className="mt-1.5 text-sm text-red-400">{validationErrors.fullName}</p>
                    )}
                </div>

                <div>
                    <label htmlFor="email" className="sr-only">
                        Email Address
                    </label>
                    <Input
                        id="email"
                        name="email"
                        type="email"
                        value={values.email}
                        onChange={handleChange("email")}
                        onBlur={handleBlur("email")}
                        placeholder="Email address"
                        autoComplete="email"
                        aria-invalid={Boolean(shouldShowError("email") && validationErrors.email)}
                        startIcon={<Mail className="h-5 w-5" />}
                        className="mt-2"
                    />
                    {shouldShowError("email") && validationErrors.email && (
                        <p className="mt-1.5 text-sm text-red-400">{validationErrors.email}</p>
                    )}
                </div>

                <div>
                    <label htmlFor="university" className="sr-only">
                        University
                    </label>
                    <Input
                        id="university"
                        name="university"
                        type="text"
                        value={values.university}
                        onChange={handleChange("university")}
                        onBlur={handleBlur("university")}
                        placeholder="University"
                        autoComplete="organization"
                        aria-invalid={Boolean(shouldShowError("university") && validationErrors.university)}
                        startIcon={<Building2 className="h-5 w-5" />}
                        className="mt-2"
                    />
                    {shouldShowError("university") && validationErrors.university && (
                        <p className="mt-1.5 text-sm text-red-400">{validationErrors.university}</p>
                    )}
                </div>

                <div>
                    <label htmlFor="faculty" className="sr-only">
                        Faculty / Department
                    </label>
                    <Input
                        id="faculty"
                        name="faculty"
                        type="text"
                        value={values.faculty}
                        onChange={handleChange("faculty")}
                        onBlur={handleBlur("faculty")}
                        placeholder="Faculty / Department"
                        autoComplete="organization-title"
                        aria-invalid={Boolean(shouldShowError("faculty") && validationErrors.faculty)}
                        startIcon={<BookOpen className="h-5 w-5" />}
                        className="mt-2"
                    />
                    {shouldShowError("faculty") && validationErrors.faculty && (
                        <p className="mt-1.5 text-sm text-red-400">{validationErrors.faculty}</p>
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
                        onChange={handleChange("password")}
                        onBlur={handleBlur("password")}
                        placeholder="Password (min. 8 characters)"
                        autoComplete="new-password"
                        aria-invalid={Boolean(shouldShowError("password") && validationErrors.password)}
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
                    {shouldShowError("password") && validationErrors.password && (
                        <p className="mt-1.5 text-sm text-red-400">{validationErrors.password}</p>
                    )}
                </div>

                <div>
                    <label htmlFor="confirmPassword" className="sr-only">
                        Confirm Password
                    </label>
                    <Input
                        id="confirmPassword"
                        name="confirmPassword"
                        type={showConfirmPassword ? "text" : "password"}
                        value={values.confirmPassword}
                        onChange={handleChange("confirmPassword")}
                        onBlur={handleBlur("confirmPassword")}
                        placeholder="Confirm Password"
                        autoComplete="new-password"
                        aria-invalid={Boolean(shouldShowError("confirmPassword") && validationErrors.confirmPassword)}
                        startIcon={<Lock className="h-5 w-5" />}
                        endIcon={
                            <button
                                type="button"
                                onClick={() => setShowConfirmPassword((prev) => !prev)}
                                className="rounded-md p-1 text-primary-blue/80 transition hover:text-primary-blue focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue/70"
                                aria-label={showConfirmPassword ? "Hide confirm password" : "Show confirm password"}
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
                    {shouldShowError("confirmPassword") && validationErrors.confirmPassword && (
                        <p className="mt-1.5 text-sm text-red-400">{validationErrors.confirmPassword}</p>
                    )}
                </div>

                <button
                    type="submit"
                    disabled={!isFormValid || isSubmitting || Boolean(user)}
                    className="mt-5 cursor-pointer inline-flex h-14 w-full items-center justify-center gap-2.5 rounded-2xl bg-gradient-yellow-cta px-6 text-lg font-bold text-slate-900 shadow-lg transition hover:brightness-105 disabled:cursor-not-allowed disabled:opacity-65"
                >
                    <UserRoundPlus className="h-5 w-5" />
                    {user
                        ? "Redirecting..."
                        : isSubmitting
                          ? "Creating Account..."
                          : "Create Account"}
                </button>

                {errorMessage && (
                    <div
                        role="alert"
                        className="mt-3 flex items-start gap-2.5 rounded-xl border border-red-400/40 bg-red-500/15 px-4 py-3 text-sm leading-relaxed text-red-200"
                    >
                        <AlertCircle
                            className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                            aria-hidden="true"
                        />
                        <div className="space-y-1.5">
                            <p>{errorMessage}</p>
                            {emailAlreadyExists && (
                                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs">
                                    <Link
                                        href={
                                            postAuthPath !== "/"
                                                ? `/login?next=${encodeURIComponent(postAuthPath)}`
                                                : "/login"
                                        }
                                        className="font-semibold text-primary-yellow underline-offset-2 hover:underline"
                                    >
                                        Sign In instead →
                                    </Link>
                                    <Link
                                        href="/reset-password"
                                        className="font-medium text-white/80 underline-offset-2 hover:text-white hover:underline"
                                    >
                                        Forgot password?
                                    </Link>
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </form>
        </div>
    );
}
