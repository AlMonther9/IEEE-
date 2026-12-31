import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import {
  getEventDetailsById,
  getEventMeetingLink,
} from "@/services/events.service";
import { EventComposerClient } from "@/components/admin/events/EventComposerClient";

export const metadata: Metadata = {
  title: "Edit Event",
};

export default async function AdminEditEventPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  await connection();
  const { id } = await params;
  const supabase = await createServerSupabaseClient();

  const [accessRes, eventRes, committeesRes, meetingLinkRes] =
    await Promise.all([
      getMyAccessContext(supabase),
      getEventDetailsById(id, supabase),
      getCommittees(undefined, supabase),
      getEventMeetingLink(id, supabase),
    ]);

  if (accessRes.error || !accessRes.data.isAdmin) {
    redirect("/admin/events");
  }

  if (eventRes.error || !eventRes.data) {
    notFound();
  }

  return (
    <EventComposerClient
      role={accessRes.data.role}
      committees={committeesRes.error ? [] : committeesRes.data}
      existingEvent={eventRes.data}
      existingSchedules={eventRes.data.event_schedules}
      existingSpeakers={eventRes.data.event_speakers}
      existingMeetingLink={meetingLinkRes.error ? null : meetingLinkRes.data}
    />
  );
}
