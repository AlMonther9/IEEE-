import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import { getAllNewsPosts } from "@/services/news.service";
import {
  getEmailLogs,
  getEmailSubscribers,
  getEmailTemplates,
} from "@/services/newsletter.service";
import { listSiteMedia, type SiteMediaFile } from "@/services/storage.service";
import { SettingsClient } from "@/components/admin/settings/SettingsClient";

export const metadata: Metadata = {
  title: "Settings",
};

export default async function AdminSettingsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const supabase = await createServerSupabaseClient();

  const accessRes = await getMyAccessContext(supabase);
  if (accessRes.error || !accessRes.data.isStaff) {
    redirect("/");
  }
  const access = accessRes.data;

  const [subsRes, logsRes, templatesRes, newsRes, committeesRes, mediaLists] =
    await Promise.all([
      getEmailSubscribers({}, supabase),
      getEmailLogs({ limit: 100 }, supabase),
      getEmailTemplates(supabase),
      access.isAdmin
        ? getAllNewsPosts(undefined, supabase)
        : Promise.resolve(null),
      access.isAdmin
        ? getCommittees(undefined, supabase)
        : Promise.resolve(null),
      access.isAdmin
        ? Promise.all([
            listSiteMedia("", supabase),
            listSiteMedia("general", supabase),
            listSiteMedia("events", supabase),
            listSiteMedia("sponsors", supabase),
            listSiteMedia("partners", supabase),
          ])
        : Promise.resolve([]),
    ]);

  const combinedMedia: SiteMediaFile[] = [];
  for (const res of mediaLists) {
    if (!res.error) {
      combinedMedia.push(...res.data);
    }
  }

  const initialTab =
    query.tab === "logs" ||
    query.tab === "templates" ||
    (query.tab === "content" && access.isAdmin)
      ? query.tab
      : "subscribers";

  return (
    <SettingsClient
      access={access}
      initialTab={initialTab}
      initialSubscribers={subsRes.error ? [] : subsRes.data}
      initialLogs={logsRes.error ? [] : logsRes.data}
      initialTemplates={templatesRes.error ? [] : templatesRes.data}
      initialNews={newsRes && !newsRes.error ? newsRes.data : []}
      initialCommittees={
        committeesRes && !committeesRes.error ? committeesRes.data : []
      }
      initialMedia={combinedMedia}
    />
  );
}
