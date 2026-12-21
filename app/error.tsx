"use client";

import Link from "next/link";
import { useEffect } from "react";

export default function GlobalAppError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") {
      console.error("Application route error:", error);
    }
  }, [error]);

  return (
    <main className="flex min-h-screen flex-col items-center justify-center bg-gradient-main px-6 py-20 text-center text-white">
      <div className="mx-auto flex max-w-lg flex-col items-center rounded-3xl border border-white/10 bg-[#0b132b]/80 p-8 shadow-2xl backdrop-blur-md sm:p-10">
        <span className="rounded-full border border-amber-400/35 bg-amber-400/15 px-3.5 py-1 text-xs font-semibold uppercase tracking-widest text-amber-300">
          Something Went Wrong
        </span>
        <h1 className="mt-4 text-3xl font-bold tracking-tight">
          Unexpected Error
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-white/70 sm:text-base">
          We ran into an issue loading this page. Please try again, or return to
          the homepage while we look into it.
        </p>
        {error.digest && (
          <p className="mt-3 text-xs text-white/45">
            Reference ID: <code>{error.digest}</code>
          </p>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={reset}
            className="cursor-pointer rounded-full bg-gradient-blue-cta px-6 py-2.5 text-sm font-semibold text-white transition hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
          >
            Try Again
          </button>
          <Link
            href="/"
            className="rounded-full border border-white/20 px-6 py-2.5 text-sm font-semibold text-white/90 transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
          >
            Back to Home
          </Link>
        </div>
      </div>
    </main>
  );
}

