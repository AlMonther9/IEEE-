import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import {
  AdminCard,
  AdminEmptyState,
  AdminLinkButton,
  AdminPageHeader,
} from "@/components/admin/ui/AdminPrimitives";

export const metadata: Metadata = { title: "Team & Comms" };

export default async function AdminTeamPage() {
  const supabase = await createServerSupabaseClient();
  const accessRes = await getMyAccessContext(supabase);
  const role = accessRes.error ? null : accessRes.data.role;

  return (
    <>
      <AdminPageHeader
        title="Team & Comms"
        subtitle="Manage branch members, target internal announcements, and broadcast notifications."
        role={role}
      />
      <AdminCard className="p-6">
        <AdminEmptyState
          title="Team & Comms workspace (Phase 3)"
          description="Member directory, member editor, internal announcements, and broadcast notifications will be implemented in Phase 3."
          action={<AdminLinkButton href="/admin">Back to Overview</AdminLinkButton>}
        />
      </AdminCard>
    </>
  );
}

