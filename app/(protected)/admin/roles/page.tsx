import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getMyAccessContext } from "@/services/auth.service";
import { getProfiles } from "@/services/profiles.service";
import { RoleManagementClient } from "@/components/admin/roles/RoleManagementClient";

export const metadata: Metadata = {
  title: "Role Management",
};

export default async function AdminRolesPage() {
  await connection();
  const supabase = await createServerSupabaseClient();

  const [userRes, accessRes, profilesRes] = await Promise.all([
    getCurrentUser(supabase),
    getMyAccessContext(supabase),
    getProfiles({ limit: 200 }, supabase),
  ]);

  if (userRes.error || !userRes.data) {
    redirect("/login?next=/admin/roles");
  }
  if (accessRes.error || !accessRes.data.isSuperAdmin) {
    redirect("/admin");
  }

  return (
    <RoleManagementClient
      currentUserId={userRes.data.id}
      initialProfiles={profilesRes.error ? [] : profilesRes.data}
    />
  );
}
