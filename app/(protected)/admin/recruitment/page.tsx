import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import { getAllApplications } from "@/services/membership.service";
import { RecruitmentClient } from "@/components/admin/recruitment/RecruitmentClient";

export const metadata: Metadata = {
  title: "Recruitment",
};

export default async function AdminRecruitmentPage() {
  await connection();
  const supabase = await createServerSupabaseClient();

  const [accessRes, appsRes, committeesRes] = await Promise.all([
    getMyAccessContext(supabase),
    getAllApplications({}, supabase),
    getCommittees(undefined, supabase),
  ]);

  if (accessRes.error || !accessRes.data.isStaff) {
    redirect("/");
  }

  return (
    <RecruitmentClient
      role={accessRes.data.role}
      initialApplications={appsRes.error ? [] : appsRes.data}
      committees={committeesRes.error ? [] : committeesRes.data}
    />
  );
}
