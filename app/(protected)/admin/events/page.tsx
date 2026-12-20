import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import {
  AdminCard,
  AdminEmptyState,
  AdminLinkButton,
  AdminPageHeader,
} from "@/components/admin/ui/AdminPrimitives";

export const metadata: Metadata = { title: "Events Hub" };

export default async function AdminEventsPage() {
  const supabase = await createServerSupabaseClient();
  const accessRes = await getMyAccessContext(supabase);
  const role = accessRes.error ? null : accessRes.data.role;

  return (
    <>
      <AdminPageHeader
        title="Events Hub"
        subtitle="View event statuses, registrations, attendance, and certificates."
        role={role}
      />
      <AdminCard className="p-6">
        <AdminEmptyState
          title="Events Hub workspace (Phase 4)"
          description="All events table, Create/Edit Event composer, live attendee check-in, PDF certificate issuance, and analytics will be implemented in Phase 4."
          action={<AdminLinkButton href="/admin">Back to Overview</AdminLinkButton>}
        />
      </AdminCard>
    </>
  );
}

