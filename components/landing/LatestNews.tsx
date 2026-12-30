"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { stripMarkdown } from "@/lib/markdown";
import { getPublishedEvents } from "@/services/events.service";
import type { EventRow } from "@/types/database.types";

const FALLBACK_COVER = "/event/EventCover.jpg";

const categoryLabels: Record<string, string> = {
  workshop: "Workshop",
  competition: "Competition",
  event: "Event",
};

function resolveCoverSrc(coverImageUrl: string | null): {
  src: string;
  isRemote: boolean;
} {
  const raw = coverImageUrl?.trim();
  if (!raw) return { src: FALLBACK_COVER, isRemote: false };

  // Local absolute path (reject protocol-relative URLs).
  if (raw.startsWith("/") && !raw.startsWith("//")) {
    return { src: raw, isRemote: false };
  }

  try {
    const url = new URL(raw);
    if (url.protocol === "http:" || url.protocol === "https:") {
      return { src: raw, isRemote: true };
    }
  } catch {
    // Invalid URL — fall through to fallback.
  }
  return { src: FALLBACK_COVER, isRemote: false };
}

function LatestNewsCard({ event }: { event: EventRow }) {
  const resolved = resolveCoverSrc(event.cover_image_url);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const useFallback = failedSrc === resolved.src;
  const imageSrc = useFallback ? FALLBACK_COVER : resolved.src;
  const isRemote = useFallback ? false : resolved.isRemote;

  const category = event.category?.trim().toLowerCase() ?? "";
  const categoryLabel = categoryLabels[category] ?? "Event";
  const slug = event.slug?.trim() || event.id;
  const description = stripMarkdown(event.description);

  return (
    <Link
      href={`/events/${encodeURIComponent(slug)}`}
      className="group block"
    >
      <article className="rounded-2xl overflow-hidden bg-events-card border border-white/5 hover:shadow-[var(--shadow-events-card-hover)] transition-all duration-500 group-hover:-translate-y-1">
        {/* Image */}
        <div className="relative aspect-[16/10] overflow-hidden">
          <Image
            src={imageSrc}
            alt={event.title}
            fill
            unoptimized={isRemote}
            onError={() => setFailedSrc(resolved.src)}
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
          {/* Overlay gradient */}
          <div className="absolute inset-0 bg-gradient-to-t from-[#0f1230]/80 to-transparent" />

          {/* Badge */}
          <div className="absolute top-3 left-3">
            <span
              className={`px-3 py-1 text-xs font-semibold rounded-full backdrop-blur-sm ${
                category === "competition"
                  ? "bg-primary-yellow/20 text-primary-yellow border border-primary-yellow/30"
                  : "bg-primary-blue/20 text-blue-300 border border-primary-blue/30"
              }`}
            >
              {categoryLabel}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="p-5">
          <h3 className="text-lg font-bold text-white mb-2 group-hover:text-primary-blue transition-colors line-clamp-1">
            {event.title}
          </h3>

          {description ? (
            <p className="text-white/40 text-sm leading-relaxed mb-4 line-clamp-2">
              {description}
            </p>
          ) : null}

          <span className="inline-flex items-center gap-1.5 text-primary-blue text-sm font-medium group-hover:gap-2.5 transition-all">
            Learn More
            <svg
              className="w-4 h-4"
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M17 8l4 4m0 0l-4 4m4-4H3"
              />
            </svg>
          </span>
        </div>
      </article>
    </Link>
  );
}

type LoadStatus = "loading" | "success" | "error";

export default function LatestNews() {
  const [events, setEvents] = useState<EventRow[]>([]);
  const [status, setStatus] = useState<LoadStatus>("loading");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  useEffect(() => {
    let cancelled = false;

    async function loadEvents() {
      // NOTE(#48, unresolved ambiguity): required call is
      // getPublishedEvents({ limit: 3 }), but the shared service orders
      // starts_at ascending, so this returns the 3 earliest-starting events,
      // not latest-first. Do not claim latest-first ordering — needs a
      // service-side ordering decision (out of scope for #48).
      const result = await getPublishedEvents({ limit: 3 });
      if (cancelled) return;
      if (result.error) {
        setErrorMessage(result.error.message || "Failed to load events.");
        setStatus("error");
        return;
      }
      setEvents((result.data ?? []).slice(0, 3));
      setErrorMessage(null);
      setStatus("success");
    }

    loadEvents();

    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  function handleRetry() {
    setStatus("loading");
    setErrorMessage(null);
    setReloadKey((key) => key + 1);
  }

  return (
    <section
      id="latest-news"
      className="relative w-full py-20 md:py-28 overflow-hidden"
      style={{
        background:
          "linear-gradient(174.85deg, rgba(28, 78, 216, 0.04) -17.78%, rgba(6, 18, 49, 0.2) 74.6%)",
      }}
    >
      {/* Section header */}
      <div className="text-center mb-14 px-4">
        <h2 className="text-3xl md:text-4xl font-bold text-white mb-4">
          Latest News &{" "}
          <span className="bg-gradient-header bg-clip-text text-transparent">
            Events
          </span>
        </h2>
        <p className="text-white/50 text-sm md:text-base max-w-lg mx-auto">
          Stay informed about our latest events, workshops, and announcements.
        </p>
      </div>

      {status === "loading" ? (
        <div
          aria-busy="true"
          aria-label="Loading events"
          className="max-w-6xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8"
        >
          {[0, 1, 2].map((index) => (
            <div
              key={index}
              className="rounded-2xl overflow-hidden bg-events-card border border-white/5 animate-pulse"
            >
              <div className="aspect-[16/10] bg-white/5" />
              <div className="p-5 space-y-3">
                <div className="h-5 w-3/4 rounded bg-white/10" />
                <div className="h-4 w-full rounded bg-white/5" />
                <div className="h-4 w-2/3 rounded bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      ) : status === "error" ? (
        <div className="text-center px-6" role="alert">
          <p className="text-white/60 text-sm md:text-base mb-4">
            {errorMessage ?? "Failed to load events."}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="inline-flex items-center px-5 py-2 rounded-full bg-primary-blue/20 text-blue-300 border border-primary-blue/30 text-sm font-medium hover:bg-primary-blue/30 transition-colors"
          >
            Retry
          </button>
        </div>
      ) : events.length === 0 ? (
        <p className="text-center text-white/50 text-sm md:text-base px-6">
          No events available yet. Please check back soon.
        </p>
      ) : (
        /* Events grid */
        <div className="max-w-6xl mx-auto px-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
          {events.map((event) => (
            <LatestNewsCard key={event.id} event={event} />
          ))}
        </div>
      )}
    </section>
  );
}
