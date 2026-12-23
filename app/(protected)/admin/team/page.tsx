import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getAllBoardLeaders } from "@/services/about.service";
import { getInternalAnnouncements } from "@/services/announcements.service";
import { getCommittees } from "@/services/committees.service";
import { getAllEvents } from "@/services/events.service";
import { getMembers } from "@/services/membership.service";
import { getAllNotifications } from "@/services/notifications.service";
import { getProfiles } from "@/services/profiles.service";
import { TeamCommsClient } from "@/components/admin/team/TeamCommsClient";

export const metadata: Metadata = {
  title: "Team & Comms",
};

export default async function AdminTeamPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const supabase = await createServerSupabaseClient();

  const [
    accessRes,
    membersRes,
    leadersRes,
    announcementsRes,
    notificationsRes,
    committeesRes,
    eventsRes,
    profilesRes,
  ] = await Promise.all([
    getMyAccessContext(supabase),
    getMembers({}, supabase),
    getAllBoardLeaders(supabase),
    getInternalAnnouncements(supabase),
    getAllNotifications(20, supabase),
    getCommittees(undefined, supabase),
    getAllEvents(undefined, supabase),
    getProfiles({ limit: 100 }, supabase),
  ]);

  if (accessRes.error || !accessRes.data.isStaff) {
    redirect("/");
  }

  const initialTab =
    query.tab === "officers" ||
    query.tab === "announcements" ||
    query.tab === "notifications"
      ? query.tab
      : "members";

  return (
    <TeamCommsClient
      role={accessRes.data.role}
      isAdmin={accessRes.data.isAdmin}
      initialTab={initialTab}
      initialMembers={membersRes.error ? [] : membersRes.data}
      initialLeaders={leadersRes.error ? [] : leadersRes.data}
      initialAnnouncements={
        announcementsRes.error ? [] : announcementsRes.data
      }
      initialNotifications={
        notificationsRes.error ? [] : notificationsRes.data
      }
      committees={committeesRes.error ? [] : committeesRes.data}
      events={eventsRes.error ? [] : eventsRes.data}
      profiles={profilesRes.error ? [] : profilesRes.data}
    />
  );
}
