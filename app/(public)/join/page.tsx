import type { Metadata } from "next";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import { getMyProfile } from "@/services/profiles.service";
import { TeamRegistrationForm } from "@/components/join/TeamRegistrationForm";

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

  if (user) {
    const [profileRes, accessRes] = await Promise.all([
      getMyProfile(supabase),
      getMyAccessContext(supabase),
    ]);
    if (!profileRes.error) {
      initialProfile = profileRes.data;
    }
    if (!accessRes.error && accessRes.data) {
      isMember = accessRes.data.isMember;
    }
  }

  return (
    <TeamRegistrationForm
      committees={committeesRes.error ? [] : committeesRes.data}
      initialCommitteeId={query.committee ?? ""}
      isAuthenticated={Boolean(user)}
      isMember={isMember}
      userEmail={user?.email ?? ""}
      initialProfile={initialProfile}
    />
  );
}
