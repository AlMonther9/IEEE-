import type { Metadata } from "next";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import { getMyApplications } from "@/services/membership.service";
import { getMyProfile } from "@/services/profiles.service";
import {
  TeamRegistrationForm,
  type ActiveApplicationSummary,
} from "@/components/join/TeamRegistrationForm";
import type { AppRole } from "@/types/database.types";

export const metadata: Metadata = {
  title: "Team Registration",
  description:
    "Apply to join an IEEE South Valley University Student Branch committee and start engineering real-world projects.",
};

export default async function JoinPage({
  searchParams,
}: {
  searchParams: Promise<{ committee?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const supabase = await createServerSupabaseClient();

  const [committeesRes, userRes] = await Promise.all([
    getCommittees(undefined, supabase),
    getCurrentUser(supabase),
  ]);

  const user = userRes.error ? null : userRes.data;

  let initialProfile = null;
  let isMember = false;
  let isStaff = false;
  let userRole: AppRole | null = null;
  let activeApplication: ActiveApplicationSummary | null = null;

  if (user) {
    const [profileRes, accessRes, appsRes] = await Promise.all([
      getMyProfile(supabase),
      getMyAccessContext(supabase),
      getMyApplications(supabase),
    ]);
    if (!profileRes.error) {
      initialProfile = profileRes.data;
    }
    if (!accessRes.error && accessRes.data) {
      isMember = accessRes.data.isMember;
      isStaff = accessRes.data.isStaff;
      userRole = accessRes.data.role;
    }
    if (!isMember && !appsRes.error && appsRes.data) {
      const openApp = appsRes.data.find(
        (app) =>
          app.status === "pending_interview" || app.status === "interviewed"
      );
      if (openApp) {
        activeApplication = {
          id: openApp.id,
          committeeName: openApp.committees?.name ?? "IEEE SVU SB",
          status: openApp.status,
          createdAt: openApp.created_at,
          interviewAt: openApp.interview_at,
        };
      }
    }
  }

  return (
    <TeamRegistrationForm
      committees={committeesRes.error ? [] : committeesRes.data}
      initialCommitteeId={query.committee ?? ""}
      isAuthenticated={Boolean(user)}
      isMember={isMember}
      isStaff={isStaff}
      userRole={userRole}
      activeApplication={activeApplication}
      userEmail={user?.email ?? ""}
      initialProfile={initialProfile}
    />
  );
}
