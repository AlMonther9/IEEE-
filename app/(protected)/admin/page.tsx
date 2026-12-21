import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getCurrentUser, getMyAccessContext } from "@/services/auth.service";
import { getDashboardStats } from "@/services/dashboard.service";
import { getAllEvents, getEventAdminStats } from "@/services/events.service";
import { getAllApplications } from "@/services/membership.service";
import { getAllNewsPosts } from "@/services/news.service";
import { getProfiles } from "@/services/profiles.service";
import { OverviewClient } from "@/components/admin/overview/OverviewClient";
import type { DashboardStats } from "@/types/database.types";

export const metadata: Metadata = {
  title: "Overview",
};

const EMPTY_STATS: DashboardStats = {
  total_members: 0,
  active_events: 0,
  certificates_issued: 0,
  applications_total: 0,
  applications_open: 0,
};

export default async function AdminOverviewPage() {
  await connection();
  const supabase = await createServerSupabaseClient();

  const [userRes, accessRes] = await Promise.all([
    getCurrentUser(supabase),
    getMyAccessContext(supabase),
  ]);

  if (userRes.error || !userRes.data) {
    redirect("/login?next=/admin");
  }
  if (accessRes.error || !accessRes.data || !accessRes.data.isStaff) {
    redirect("/");
  }

  const access = accessRes.data;

  const [statsRes, eventsRes, eventStatsRes, appsRes, newsRes, profilesRes] =
    await Promise.all([
      getDashboardStats(supabase),
      getAllEvents(undefined, supabase),
      getEventAdminStats(undefined, supabase),
      access.isAdmin ? Promise.resolve(null) : getAllApplications({}, supabase),
      access.isAdmin && !access.isSuperAdmin
        ? getAllNewsPosts(undefined, supabase)
        : Promise.resolve(null),
      access.isSuperAdmin
        ? getProfiles({ limit: 8 }, supabase)
        : Promise.resolve(null),
    ]);

  return (
    <OverviewClient
      data={{
        currentUserId: userRes.data.id,
        access,
        stats: statsRes.error ? EMPTY_STATS : statsRes.data,
        events: eventsRes.error ? [] : eventsRes.data,
        eventStats: eventStatsRes.error ? [] : eventStatsRes.data,
        applications: appsRes && !appsRes.error ? appsRes.data : [],
        newsPosts: newsRes && !newsRes.error ? newsRes.data : [],
        profiles: profilesRes && !profilesRes.error ? profilesRes.data : [],
      }}
    />
  );
}
