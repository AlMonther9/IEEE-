import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { connection } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import { getAllApplications } from "@/services/membership.service";
import { ApplicationReviewClient } from "@/components/admin/recruitment/ApplicationReviewClient";

export const metadata: Metadata = {
  title: "Applicant Review",
};

export default async function AdminApplicationReviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ step?: string }>;
}) {
  await connection();
  const [{ id }, query] = await Promise.all([params, searchParams]);

  const supabase = await createServerSupabaseClient();
  const [accessRes, appsRes, committeesRes] = await Promise.all([
    getMyAccessContext(supabase),
    getAllApplications({}, supabase),
    getCommittees(undefined, supabase),
  ]);

  if (accessRes.error || !accessRes.data.isStaff) {
    redirect("/");
  }

  const application = appsRes.error
    ? undefined
    : appsRes.data.find((app) => app.id === id);

  if (!application) {
    notFound();
  }

  const initialStep =
    query.step === "interview" || query.step === "decision"
      ? query.step
      : "review";

  return (
    <ApplicationReviewClient
      initialApplication={application}
      committees={committeesRes.error ? [] : committeesRes.data}
      initialStep={initialStep}
    />
  );
}
