import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import EventHero from '@/components/events/EventHero';
import { stripMarkdown } from '@/lib/markdown';
import { getSiteUrl } from '@/lib/site-url';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/services/auth.service';
import { getMyProfile } from '@/services/profiles.service';
import {
  getEventDetailsById,
  getEventDetailsBySlug,
  getEventMeetingLink,
  getMyEventRegistrations,
} from '@/services/events.service';

const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const client = await createServerSupabaseClient();
  let result = UUID_PATTERN.test(id)
    ? await getEventDetailsById(id, client)
    : await getEventDetailsBySlug(id, client);

  if (UUID_PATTERN.test(id) && result.error?.code === 'PGRST116') {
    result = await getEventDetailsBySlug(id, client);
  }

  if (result.error || !result.data || result.data.status !== 'published') {
    return {
      title: 'Event',
    };
  }

  const event = result.data;
  const canonicalPath = `/events/${encodeURIComponent(event.slug || event.id)}`;
  const plainDescription = stripMarkdown(event.description);
  const description =
    plainDescription.slice(0, 160) ||
    `Join ${event.title} hosted by IEEE SVU Student Branch.`;

  return {
    title: event.title,
    description,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      title: event.title,
      description,
      url: canonicalPath,
      type: 'article',
      ...(event.cover_image_url
        ? {
            images: [
              {
                url: event.cover_image_url,
                alt: event.title,
              },
            ],
          }
        : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title: event.title,
      description,
      ...(event.cover_image_url ? { images: [event.cover_image_url] } : {}),
    },
  };
}

function isRegistrationClosedAt(closesAt: number): boolean {
  return closesAt < Date.now();
}

export default async function EventDetailsPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const client = await createServerSupabaseClient();
  let result = UUID_PATTERN.test(id)
    ? await getEventDetailsById(id, client)
    : await getEventDetailsBySlug(id, client);

  if (UUID_PATTERN.test(id) && result.error?.code === 'PGRST116') {
    result = await getEventDetailsBySlug(id, client);
  }
  if (result.error) {
    if (result.error.code === 'PGRST116') notFound();
    throw new Error('Failed to load event details.');
  }
  const event = result.data;
  if (event.status !== 'published') notFound();

  const auth = await getCurrentUser(client);
  const userId = auth.data?.id ?? null;
  const [registrations, profileResult] = userId
    ? await Promise.all([
        getMyEventRegistrations(client),
        getMyProfile(client),
      ])
    : [null, null];
  const userProfile = userId
    ? {
        fullName:
          profileResult?.data?.full_name ??
          (typeof auth.data?.user_metadata?.full_name === 'string'
            ? auth.data.user_metadata.full_name
            : ''),
        phone: profileResult?.data?.phone ?? null,
      }
    : null;
  const registration = registrations?.data?.find((item) => item.event_id === event.id);
  const hasActiveRegistration = Boolean(
    registration && registration.status !== 'cancelled'
  );
  const isOnlineEvent =
    Boolean(event.is_online) ||
    /online|zoom|meet\.google|teams\.microsoft|webinar/i.test(
      event.location ?? ''
    );
  // Strictly load the online meeting link ONLY when the user has an active registration
  // (also enforced at the database layer via RLS on `public.event_meeting_links`).
  const meetingLinkResult =
    userId && hasActiveRegistration && isOnlineEvent
      ? await getEventMeetingLink(event.id, client)
      : null;
  const initialMeetingLink =
    meetingLinkResult && !meetingLinkResult.error
      ? meetingLinkResult.data
      : null;
  const registrationError = auth.error
    ? 'Unable to verify your session. Please refresh and try again.'
    : registrations?.error
      ? 'Unable to load your registration. Please refresh and try again.'
      : null;
  const closesAt = Math.min(
    Date.parse(event.registration_deadline ?? event.ends_at ?? event.starts_at),
    Date.parse(event.ends_at ?? event.starts_at),
  );

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/events/${encodeURIComponent(event.slug || event.id)}`;
  const publicOnlineLabel =
    event.location && !/^https?:\/\//i.test(event.location.trim())
      ? event.location.trim()
      : 'Online Event';
  const eventJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Event',
    name: event.title,
    description:
      stripMarkdown(event.description) ||
      `Join ${event.title} hosted by IEEE SVU Student Branch.`,
    startDate: event.starts_at,
    ...(event.ends_at ? { endDate: event.ends_at } : {}),
    eventStatus: 'https://schema.org/EventScheduled',
    ...(isOnlineEvent
      ? {
          eventAttendanceMode:
            'https://schema.org/OnlineEventAttendanceMode',
          location: {
            '@type': 'VirtualLocation',
            name: publicOnlineLabel,
          },
        }
      : event.location
        ? {
            location: {
              '@type': 'Place',
              name: event.location,
              ...(event.location_map_url
                ? { hasMap: event.location_map_url }
                : {}),
            },
          }
        : {}),
    url: canonicalUrl,
    ...(event.cover_image_url ? { image: [event.cover_image_url] } : {}),
    organizer: {
      '@type': 'Organization',
      name: 'IEEE SVU Student Branch',
      url: siteUrl,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify(eventJsonLd).replace(/</g, '\\u003c'),
        }}
      />
      <EventHero
        key={`${event.id}:${userId ?? 'guest'}`}
        event={event}
        routeId={id}
        userId={userId}
        userProfile={userProfile}
        registration={registration ? {
          id: registration.id,
          status: registration.status,
          attended: registration.event_attendance?.attended ?? null,
        } : null}
        initialMeetingLink={initialMeetingLink}
        registrationError={registrationError}
        closesAt={closesAt}
        isRegistrationClosed={isRegistrationClosedAt(closesAt)}
      />
    </>
  );
}
