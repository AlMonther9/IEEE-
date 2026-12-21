import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import { EventComposerClient } from "@/components/admin/events/EventComposerClient";

export const metadata: Metadata = {
  title: "Create New Event",
};

export default async function AdminCreateEventPage() {
  await connection();
  const supabase = await createServerSupabaseClient();
  const [accessRes, committeesRes] = await Promise.all([
    getMyAccessContext(supabase),
    getCommittees(undefined, supabase),
  ]);
  if (accessRes.error || !accessRes.data.isAdmin) {
    redirect("/admin/events");
  }

  return (
    <EventComposerClient
      role={accessRes.data.role}
      committees={committeesRes.error ? [] : committeesRes.data}
    />
  );
}
