import type { Metadata } from "next";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import {
  AdminCard,
  AdminEmptyState,
  AdminLinkButton,
  AdminPageHeader,
} from "@/components/admin/ui/AdminPrimitives";

export const metadata: Metadata = { title: "Recruitment" };

export default async function AdminRecruitmentPage() {
  const supabase = await createServerSupabaseClient();
  const accessRes = await getMyAccessContext(supabase);
  const role = accessRes.error ? null : accessRes.data.role;

  return (
    <>
      <AdminPageHeader
        title="Recruitment"
        subtitle="Review CVs, schedule interviews, and accept or reject applicants."
        role={role}
      />
      <AdminCard className="p-6">
        <AdminEmptyState
          title="Recruitment workspace (Phase 2)"
          description="Applicant queue, CV preview, interview scheduling, and accept/reject flows will be implemented in Phase 2."
          action={<AdminLinkButton href="/admin">Back to Overview</AdminLinkButton>}
        />
      </AdminCard>
    </>
  );
}

