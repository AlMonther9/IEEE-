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

export const metadata: Metadata = { title: "Role Management" };

export default async function AdminRolesPage() {
  const supabase = await createServerSupabaseClient();
  const accessRes = await getMyAccessContext(supabase);
  if (accessRes.error || !accessRes.data.isSuperAdmin) {
    redirect("/admin");
  }

  return (
    <>
      <AdminPageHeader
        title="Role Management"
        subtitle="Change another user's access level. Your own role is protected."
        role={accessRes.data.role}
      />
      <AdminCard className="p-6">
        <AdminEmptyState
          title="Role Management workspace (Phase 5)"
          description="Full searchable account directory with role filtering and confirmation dialogs will be implemented in Phase 5."
          action={<AdminLinkButton href="/admin">Back to Overview</AdminLinkButton>}
        />
      </AdminCard>
    </>
  );
}

