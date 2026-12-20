import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import {
  AdminCard,
  AdminEmptyState,
  AdminLinkButton,
  AdminPageHeader,
} from "@/components/admin/ui/AdminPrimitives";

export const metadata: Metadata = { title: "Create Event" };

export default async function AdminCreateEventPage() {
  const supabase = await createServerSupabaseClient();
  const accessRes = await getMyAccessContext(supabase);
  if (accessRes.error || !accessRes.data.isAdmin) {
    redirect("/admin/events");
  }

  return (
    <>
      <AdminPageHeader
        title="Create New Event"
        subtitle="Add the information visitors will see on the public event page."
        backHref="/admin/events"
        backLabel="Events Hub"
        role={accessRes.data.role}
      />
      <AdminCard className="p-6">
        <AdminEmptyState
          title="Event composer (Phase 4)"
          description="Cover upload, schedule, speakers, Google Maps link, and publish controls will be implemented in Phase 4."
          action={<AdminLinkButton href="/admin/events">Back to Events Hub</AdminLinkButton>}
        />
      </AdminCard>
    </>
  );
}

