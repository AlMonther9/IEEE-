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

export const metadata: Metadata = { title: "Sponsors & Partners" };

export default async function AdminSponsorsPage() {
  const supabase = await createServerSupabaseClient();
  const accessRes = await getMyAccessContext(supabase);
  if (accessRes.error || !accessRes.data.isAdmin) {
    redirect("/admin");
  }

  return (
    <>
      <AdminPageHeader
        title="Sponsors & partners"
        subtitle="Manage which organizations appear on the public website and review sponsor applications."
        role={accessRes.data.role}
      />
      <AdminCard className="p-6">
        <AdminEmptyState
          title="Sponsors & Partners workspace (Phase 5)"
          description="Public sponsor/partner management and sponsor applications review will be implemented in Phase 5."
          action={<AdminLinkButton href="/admin">Back to Overview</AdminLinkButton>}
        />
      </AdminCard>
    </>
  );
}

