"use client";

import Link from "next/link";
import { AlertTriangle, RotateCcw } from "lucide-react";
import { useEffect } from "react";

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Admin dashboard error:", error);
    }
  }, [error]);

  return (
    <div className="flex min-h-[60vh] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-[#010318]/10 bg-white p-8 text-center shadow-[0_8px_30px_rgba(1,3,24,0.06)]">
        <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600">
          <AlertTriangle className="size-6" aria-hidden="true" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-[#010318]">
          Unable to load this section
        </h2>
        <p className="mt-2 text-sm leading-relaxed text-[#010318]/65">
          Something went wrong while fetching dashboard data. Your changes were
          not lost — try reloading this panel.
        </p>
        {error.digest && (
          <p className="mt-2 text-xs text-[#010318]/45">
            Reference: <code>{error.digest}</code>
          </p>
        )}

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-[#0917a9] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#07128a]"
          >
            <RotateCcw className="size-4" aria-hidden="true" />
            Try Again
          </button>
          <Link
            href="/admin"
            className="rounded-xl border border-[#010318]/15 px-4 py-2.5 text-sm font-semibold text-[#010318]/80 transition hover:bg-[#010318]/5"
          >
            Back to Overview
          </Link>
        </div>
      </div>
    </div>
  );
}

