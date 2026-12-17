import { notFound } from 'next/navigation';
import EventHero from '@/components/events/EventHero';
import { createServerSupabaseClient } from '@/lib/supabase/server';
import { getCurrentUser } from '@/services/auth.service';
import {
  getEventDetailsById,
  getEventDetailsBySlug,
  getMyEventRegistrations,
} from '@/services/events.service';

const UUID_PATTERN = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i;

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
  const registrations = userId ? await getMyEventRegistrations(client) : null;
  const registration = registrations?.data?.find((item) => item.event_id === event.id);
  const registrationError = auth.error
    ? 'Unable to verify your session. Please refresh and try again.'
    : registrations?.error
      ? 'Unable to load your registration. Please refresh and try again.'
      : null;
  const closesAt = Math.min(
    Date.parse(event.registration_deadline ?? event.ends_at ?? event.starts_at),
    Date.parse(event.ends_at ?? event.starts_at),
  );

  return (
    <EventHero
      key={`${event.id}:${userId ?? 'guest'}`}
      event={event}
      routeId={id}
      userId={userId}
      registration={registration ? {
        id: registration.id,
        status: registration.status,
        attended: registration.event_attendance?.attended ?? null,
      } : null}
      registrationError={registrationError}
      closesAt={closesAt}
      isRegistrationClosed={isRegistrationClosedAt(closesAt)}
    />
  );
}
