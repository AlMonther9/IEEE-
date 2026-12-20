import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import {
  AdminCard,
  AdminEmptyState,
  AdminLinkButton,
  AdminPageHeader,
} from "@/components/admin/ui/AdminPrimitives";

export const metadata: Metadata = { title: "Settings" };

export default async function AdminSettingsPage() {
  const supabase = await createServerSupabaseClient();
  const accessRes = await getMyAccessContext(supabase);
  const role = accessRes.error ? null : accessRes.data.role;

  return (
    <>
      <AdminPageHeader
        title="Settings"
        subtitle="Manage newsletter operations, email templates, and public website content."
        role={role}
      />
      <AdminCard className="p-6">
        <AdminEmptyState
          title="Settings & Website Content workspace (Phase 6)"
          description="Newsletter subscribers, email delivery logs, reusable email templates, news articles, committees, and site media will be implemented in Phase 6."
          action={<AdminLinkButton href="/admin">Back to Overview</AdminLinkButton>}
        />
      </AdminCard>
    </>
  );
}

