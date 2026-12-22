"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/hooks/useToast";

function getAuthErrorCopy(
  errorCode: string | null,
  errorDescription: string | null
): { title: string; description: string } {
  const normalizedCode = (errorCode ?? "").toLowerCase();
  const normalizedDesc = (errorDescription ?? "").toLowerCase();

  if (
    normalizedCode === "otp_expired" ||
    normalizedDesc.includes("expired") ||
    normalizedDesc.includes("invalid")
  ) {
    return {
      title: "Email link expired",
      description:
        "This link has expired or was already used. Please request a new confirmation or password reset link.",
    };
  }

  return {
    title: "Link could not be verified",
    description:
      "We couldn't complete this link. Please sign in or request a fresh email link.",
  };
}

function AuthVerifiedToastInner() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { toast } = useToast();
  const hasShownRef = useRef(false);

  useEffect(() => {
    if (hasShownRef.current) {
      return;
    }

    if (searchParams.get("verified") === "1") {
      hasShownRef.current = true;
      toast({
        variant: "success",
        title: "Email verified!",
        description: "Welcome to IEEE SVU SB.",
      });

      const nextParams = new URLSearchParams(searchParams.toString());
      nextParams.delete("verified");
      const query = nextParams.toString();
      const nextUrl = query ? `${pathname}?${query}` : pathname;

      router.replace(nextUrl, { scroll: false });
      return;
    }

    const hashParams =
      typeof window !== "undefined" && window.location.hash.startsWith("#")
        ? new URLSearchParams(window.location.hash.slice(1))
        : null;

    const authError =
      searchParams.get("error") ?? hashParams?.get("error") ?? null;
    const errorCode =
      searchParams.get("error_code") ?? hashParams?.get("error_code") ?? null;
    const errorDescription =
      searchParams.get("error_description") ??
      hashParams?.get("error_description") ??
      null;

    if (!authError && !errorCode) {
      return;
    }

    hasShownRef.current = true;
    const copy = getAuthErrorCopy(errorCode, errorDescription);
    toast({
      variant: "error",
      title: copy.title,
      description: copy.description,
      durationMs: 7000,
    });

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("error");
    nextParams.delete("error_code");
    nextParams.delete("error_description");
    nextParams.delete("sb");
    const query = nextParams.toString();
    const nextUrl = query ? `${pathname}?${query}` : pathname;

    if (typeof window !== "undefined") {
      window.history.replaceState(null, "", nextUrl);
    }
    router.replace(nextUrl, { scroll: false });
  }, [pathname, router, searchParams, toast]);

  return null;
}

export default function AuthVerifiedToast() {
  return (
    <Suspense fallback={null}>
      <AuthVerifiedToastInner />
    </Suspense>
  );
}
