"use client";

import { Suspense, useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/hooks/useToast";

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

    if (searchParams.get("verified") !== "1") {
      return;
    }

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
