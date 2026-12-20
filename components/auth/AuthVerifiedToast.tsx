"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useToast } from "@/hooks/useToast";

export default function AuthVerifiedToast() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const toast = useToast();
  const hasShownRef = useRef(false);

  useEffect(() => {
    if (hasShownRef.current) {
      return;
    }

    if (searchParams.get("verified") !== "1") {
      return;
    }

    hasShownRef.current = true;
    toast.success("Email verified! Welcome to IEEE SVU.");

    const nextParams = new URLSearchParams(searchParams.toString());
    nextParams.delete("verified");
    const query = nextParams.toString();
    const nextUrl = query ? `${pathname}?${query}` : pathname;

    router.replace(nextUrl, { scroll: false });
  }, [pathname, router, searchParams, toast]);

  return null;
}
