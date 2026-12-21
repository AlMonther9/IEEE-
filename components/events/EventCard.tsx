'use client';

import { useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { Calendar, MapPin, ArrowRight, Users } from 'lucide-react';
import type { EventRow } from '@/types/database.types';

const FALLBACK_COVER = '/event/EventCover.jpg';

const dateFormatter = new Intl.DateTimeFormat('en-GB', {
  timeZone: 'Africa/Cairo',
  day: 'numeric',
  month: 'short',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

const categoryLabels: Record<string, string> = {
  workshop: 'Workshop',
  competition: 'Competition',
  event: 'Event',
};

const badgeStyles: Record<string, string> = {
  workshop: 'bg-gradient-blue-cta text-white',
  // Event badge shares Workshop styling.
  event: 'bg-gradient-blue-cta text-white',
  competition: 'bg-gradient-yellow-cta text-black font-bold',
};

function resolveCoverSrc(coverImageUrl: string | null): {
  src: string;
  isRemote: boolean;
} {
  const raw = coverImageUrl?.trim();
  if (!raw) return { src: FALLBACK_COVER, isRemote: false };

  // Local absolute path (reject protocol-relative URLs).
  if (raw.startsWith('/') && !raw.startsWith('//')) {
    return { src: raw, isRemote: false };
  }

  try {
    const url = new URL(raw);
    if (url.protocol === 'http:' || url.protocol === 'https:') {
      return { src: raw, isRemote: true };
    }
  } catch {
    // Invalid URL — fall through to fallback.
  }
  return { src: FALLBACK_COVER, isRemote: false };
}

export default function EventCard({
  event,
  committeeName,
}: {
  event: EventRow;
  committeeName?: string | null;
}) {
  const resolved = resolveCoverSrc(event.cover_image_url);
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const useFallback = failedSrc === resolved.src;
  const imageSrc = useFallback ? FALLBACK_COVER : resolved.src;
  const isRemote = useFallback ? false : resolved.isRemote;

  const category = event.category?.trim().toLowerCase() ?? '';
  const categoryLabel = categoryLabels[category] ?? 'Event';
  const badgeStyle = badgeStyles[category] ?? badgeStyles.event;

  const startDate = new Date(event.starts_at);
  const formattedDate = Number.isNaN(startDate.getTime())
    ? 'Date TBA'
    : dateFormatter.format(startDate);

  const slug = event.slug?.trim() || event.id;
  const location = event.location?.trim() || 'Location TBA';

  return (
    <Link
      href={`/events/${encodeURIComponent(slug)}`}
      className="group cursor-pointer flex flex-col bg-events-card rounded-xl overflow-hidden transition-shadow duration-300 hover:shadow-[var(--shadow-events-card-hover)]"
    >
      {/* Image */}
      <div className="relative h-[175px] w-full overflow-hidden">
        <Image
          src={imageSrc}
          alt={event.title}
          fill
          unoptimized={isRemote}
          onError={() => setFailedSrc(resolved.src)}
          className="object-cover transition-transform duration-300 group-hover:scale-105"
          sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 25vw"
        />
        <span
          className={`absolute top-3.5 left-3 px-3 py-1 rounded-full shadow-[0_0_20px_-5px_rgba(28,78,216,0.5)] text-[10.2px] leading-4 font-semibold ${badgeStyle}`}
        >
          {categoryLabel}
        </span>
      </div>

      {/* Content */}
      <div className="flex flex-col gap-4 p-5">
        <h3 className="text-white font-bold text-[17px] leading-7 transition-colors duration-300 group-hover:text-primary-yellow">
          {event.title}
        </h3>

        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <Calendar className="w-3.5 h-3.5 text-primary-blue shrink-0" />
            <span className="text-white/70 text-[11.9px] leading-5">
              {formattedDate}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-3.5 h-3.5 text-primary-blue shrink-0" />
            <span className="text-white/70 text-[11.9px] leading-5">
              {location}
            </span>
          </div>
          {committeeName && (
            <div className="flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-primary-blue shrink-0" />
              <span className="text-white/70 text-[11.9px] leading-5">
                {committeeName} Committee
              </span>
            </div>
          )}
        </div>

        <div className="mt-auto inline-flex items-center gap-2 text-primary-blue text-[11.9px] leading-5 font-medium transition-colors duration-300 group-hover:text-primary-yellow w-fit">
          View Details
          <ArrowRight className="w-4 h-4 transition-all duration-300 group-hover:translate-x-2 group-hover:text-primary-yellow" />
        </div>
      </div>
    </Link>
  );
}
