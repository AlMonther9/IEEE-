import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getAllEvents, getEventAdminStats } from "@/services/events.service";
import { EventsHubClient } from "@/components/admin/events/EventsHubClient";

export const metadata: Metadata = {
  title: "Events Hub",
};

export default async function AdminEventsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; event?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const supabase = await createServerSupabaseClient();

  const [accessRes, eventsRes, statsRes] = await Promise.all([
    getMyAccessContext(supabase),
    getAllEvents(undefined, supabase),
    getEventAdminStats(undefined, supabase),
  ]);

  if (accessRes.error || !accessRes.data.isStaff) {
    redirect("/");
  }

  const initialTab =
    query.tab === "attendees" ||
    query.tab === "certificates" ||
    query.tab === "analytics"
      ? query.tab
      : "all";

  return (
    <EventsHubClient
      access={accessRes.data}
      initialTab={initialTab}
      initialEventId={query.event}
      initialEvents={eventsRes.error ? [] : eventsRes.data}
      initialEventStats={statsRes.error ? [] : statsRes.data}
    />
  );
}
