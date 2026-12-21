import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getMyAccessContext } from "@/services/auth.service";
import { getMyCertificates } from "@/services/certificates.service";
import {
  getMyEventRegistrations,
  getPublishedEvents,
} from "@/services/events.service";
import {
  getMyApplications,
  getMyMemberRecord,
} from "@/services/membership.service";
import { getMyNotifications } from "@/services/notifications.service";
import { getMyProfile } from "@/services/profiles.service";
import {
  ProfileClient,
  type ProfileTab,
} from "@/components/profile/ProfileClient";

const VALID_TABS = new Set<ProfileTab>([
  "overview",
  "events",
  "membership",
  "certificates",
  "notifications",
  "settings",
]);

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const supabase = await createServerSupabaseClient();

  const userRes = await getCurrentUser(supabase);
  if (userRes.error || !userRes.data) {
    redirect("/login?next=/profile");
  }

  const [
    profileRes,
    accessRes,
    registrationsRes,
    applicationsRes,
    memberRes,
    certificatesRes,
    notificationsRes,
    publishedEventsRes,
  ] = await Promise.all([
    getMyProfile(supabase),
    getMyAccessContext(supabase),
    getMyEventRegistrations(supabase),
    getMyApplications(supabase),
    getMyMemberRecord(supabase),
    getMyCertificates(supabase),
    getMyNotifications({}, supabase),
    getPublishedEvents({}, supabase),
  ]);

  const initialTab: ProfileTab =
    query.tab && VALID_TABS.has(query.tab as ProfileTab)
      ? (query.tab as ProfileTab)
      : "overview";

  const eventTitleMap: Record<string, string> = {};
  if (!publishedEventsRes.error) {
    for (const evt of publishedEventsRes.data) {
      eventTitleMap[evt.id] = evt.title;
    }
  }
  if (!registrationsRes.error) {
    for (const reg of registrationsRes.data) {
      if (reg.events?.id && reg.events.title) {
        eventTitleMap[reg.events.id] = reg.events.title;
      }
    }
  }

  return (
    <ProfileClient
      initialTab={initialTab}
      userEmail={userRes.data.email ?? ""}
      initialProfile={profileRes.error ? null : profileRes.data}
      access={accessRes.error ? null : accessRes.data}
      initialRegistrations={
        registrationsRes.error ? [] : registrationsRes.data
      }
      initialApplications={applicationsRes.error ? [] : applicationsRes.data}
      memberRecord={memberRes.error ? null : memberRes.data}
      initialCertificates={certificatesRes.error ? [] : certificatesRes.data}
      initialNotifications={
        notificationsRes.error ? [] : notificationsRes.data
      }
      eventTitleMap={eventTitleMap}
    />
  );
}
