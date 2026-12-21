import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import {
  getAllPartners,
  getAllSponsors,
  getSponsorApplications,
} from "@/services/sponsors.service";
import { SponsorsClient } from "@/components/admin/sponsors/SponsorsClient";

export const metadata: Metadata = {
  title: "Sponsors & Partners",
};

export default async function AdminSponsorsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  await connection();
  const query = await searchParams;
  const supabase = await createServerSupabaseClient();

  const [accessRes, sponsorsRes, partnersRes, appsRes] = await Promise.all([
    getMyAccessContext(supabase),
    getAllSponsors(supabase),
    getAllPartners(supabase),
    getSponsorApplications(undefined, supabase),
  ]);

  if (accessRes.error || !accessRes.data.isAdmin) {
    redirect("/admin");
  }

  const initialTab =
    query.tab === "sponsors" ||
    query.tab === "partners" ||
    query.tab === "applications"
      ? query.tab
      : "all";

  return (
    <SponsorsClient
      role={accessRes.data.role}
      initialTab={initialTab}
      initialSponsors={sponsorsRes.error ? [] : sponsorsRes.data}
      initialPartners={partnersRes.error ? [] : partnersRes.data}
      initialApplications={appsRes.error ? [] : appsRes.data}
    />
  );
}
