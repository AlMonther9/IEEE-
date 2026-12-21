import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getEventDetailsById } from "@/services/events.service";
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

  const [accessRes, eventRes] = await Promise.all([
    getMyAccessContext(supabase),
    getEventDetailsById(id, supabase),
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
      existingEvent={eventRes.data}
      existingSchedules={eventRes.data.event_schedules}
      existingSpeakers={eventRes.data.event_speakers}
    />
  );
}
