import { connection } from "next/server";
import Hero from "@/components/about/HeroSection";
import AboutUsCtaSection from "@/components/about/AboutCTASection";
import OrganizationalArchitectureSection from "@/components/about/OrganizationalArchitectureSection";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  DEFAULT_ABOUT_PAGE_CONTENT,
  getAboutPageContent,
  getActiveBoardLeaders,
} from "@/services/about.service";
import { getCurrentUser, getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import type { AboutPageContent, BoardLeader, Committee } from "@/types/database.types";

export default async function AboutPage() {
  await connection();

  let aboutContent: AboutPageContent = DEFAULT_ABOUT_PAGE_CONTENT;
  let leaders: BoardLeader[] = [];
  let committees: Committee[] = [];
  let isAuthenticated = false;
  let isMember = false;

  try {
    const supabase = await createServerSupabaseClient();
    const [aboutRes, leadersRes, committeesRes, userRes] = await Promise.all([
      getAboutPageContent(supabase),
      getActiveBoardLeaders(supabase),
      getCommittees(undefined, supabase),
      getCurrentUser(supabase),
    ]);

    if (!aboutRes.error) {
      aboutContent = aboutRes.data;
    }
    if (!leadersRes.error) {
      leaders = leadersRes.data;
    }
    if (!committeesRes.error) {
      committees = committeesRes.data;
    }
    if (!userRes.error && userRes.data) {
      isAuthenticated = true;
      const accessRes = await getMyAccessContext(supabase);
      if (!accessRes.error && accessRes.data) {
        isMember = accessRes.data.isMember;
      }
    }
  } catch {
    // Gracefully fall back to default copy and empty lists on transient errors.
  }

  return (
    <>
      <Hero content={aboutContent} />
      <OrganizationalArchitectureSection
        content={aboutContent}
        leaders={leaders}
        committees={committees}
        isAuthenticated={isAuthenticated}
        isMember={isMember}
      />
      <AboutUsCtaSection content={aboutContent} />
    </>
  );
}
