import type { Metadata } from "next";
import { connection } from "next/server";
import Hero from "@/components/about/HeroSection";
import { BranchStoryTimelineSection } from "@/components/about/BranchStoryTimelineSection";
import { BranchSpotlightSection } from "@/components/about/BranchSpotlightSection";
import OrganizationalArchitectureSection from "@/components/about/OrganizationalArchitectureSection";
import AboutUsCtaSection from "@/components/about/AboutCTASection";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  DEFAULT_ABOUT_MILESTONES,
  DEFAULT_ABOUT_PAGE_CONTENT,
  getAboutPageContent,
  getActiveAboutMilestones,
  getActiveBoardLeaders,
} from "@/services/about.service";
import { getCurrentUser, getMyAccessContext } from "@/services/auth.service";
import { getCommittees } from "@/services/committees.service";
import type {
  AboutMilestone,
  AboutPageContent,
  BoardLeader,
  Committee,
} from "@/types/database.types";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Discover the mission, story, executive board, and technical committees of the IEEE South Valley University Student Branch.",
  alternates: {
    canonical: "/about",
  },
};

export default async function AboutPage() {
  await connection();

  let aboutContent: AboutPageContent = DEFAULT_ABOUT_PAGE_CONTENT;
  let milestones: AboutMilestone[] = DEFAULT_ABOUT_MILESTONES;
  let leaders: BoardLeader[] = [];
  let committees: Committee[] = [];
  let isAuthenticated = false;
  let isMember = false;

  try {
    const supabase = await createServerSupabaseClient();
    const [aboutRes, milestonesRes, leadersRes, committeesRes, userRes] =
      await Promise.all([
        getAboutPageContent(supabase),
        getActiveAboutMilestones(supabase),
        getActiveBoardLeaders(supabase),
        getCommittees(undefined, supabase),
        getCurrentUser(supabase),
      ]);

    if (!aboutRes.error) {
      aboutContent = aboutRes.data;
    }
    if (!milestonesRes.error && milestonesRes.data.length > 0) {
      milestones = milestonesRes.data;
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
    // Gracefully fall back to defaults on transient errors.
  }

  return (
    <div className="relative -mt-24 overflow-x-clip bg-[#02040a] bg-[linear-gradient(180deg,#030b22_0%,#03091d_22%,#020614_55%,#02040a_100%)] text-white">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[960px] bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(28,78,216,0.22)_0%,rgba(12,28,88,0.1)_46%,transparent_76%)]"
      />
      <div className="relative z-10">
        <Hero content={aboutContent} />
        <BranchStoryTimelineSection
          content={aboutContent}
          milestones={milestones}
        />
        <BranchSpotlightSection content={aboutContent} />
        <OrganizationalArchitectureSection
          content={aboutContent}
          leaders={leaders}
          committees={committees}
          isAuthenticated={isAuthenticated}
          isMember={isMember}
        />
        <AboutUsCtaSection content={aboutContent} />
      </div>
    </div>
  );
}
