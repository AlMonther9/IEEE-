"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight, CheckCircle2, Play, Users, X } from "lucide-react";
import { parseActionTracks, parseImpactStats } from "@/services/about.service";
import type { AboutPageContent } from "@/types/database.types";

type BenefitAudience = "students" | "professors" | "branch";

const MEMBERSHIP_BENEFITS: Record<
  BenefitAudience,
  { label: string; subtitle: string; items: string[] }
> = {
  students: {
    label: "Engineering Students",
    subtitle: "How IEEE SVU SB accelerates student engineering careers",
    items: [
      "Global networking with engineers, mentors, and alumni",
      "Internships, mentorship tracks, and career opportunities",
      "Hands-on workshops, conferences, and technical courses",
      "Access to IEEE technical publications and student chapters",
      "Competitions, hackathons, and applied project building",
      "IEEE member discounts on conferences and global resources",
    ],
  },
  professors: {
    label: "Faculty & Professors",
    subtitle: "Academic leadership and global IEEE research impact",
    items: [
      "International research collaboration and knowledge exchange",
      "Global professional recognition and academic credibility",
      "Opportunities to serve on committees, review papers, and mentor",
      "Access to IEEE publications, conferences, and teaching resources",
      "Direct bridges between academia, industry, and policymakers",
      "Co-hosting specialized seminars and engineering symposia",
    ],
  },
  branch: {
    label: "Our Student Branch",
    subtitle: "Sustaining an officially recognized IEEE Egypt chapter",
    items: [
      "Official branch documentation and recognition on IEEE vTools",
      "Eligibility for national and international IEEE competitions",
      "Annual branch funding and strategic season support",
      "Joint events with IEEE SAC Egypt and sister student branches",
      "Expanding engineering programs across SVU faculties",
      "Long-term continuity and institutional credibility since 2013",
    ],
  },
};

function getSafeExternalUrl(raw: string | null | undefined): string | null {
  const trimmed = raw?.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

export function BranchSpotlightSection({
  content,
}: {
  content: AboutPageContent;
}) {
  const [audience, setAudience] = useState<BenefitAudience>("students");
  const [videoModalOpen, setVideoModalOpen] = useState(false);

  const impactStats = parseImpactStats(content.impact_stats);
  const actionTracks = parseActionTracks(content.action_tracks);
  const departments = Array.isArray(content.story_departments)
    ? content.story_departments.filter((d) => d.trim().length > 0)
    : [];
  const spotlightImg =
    content.spotlight_image_url?.trim() || "/about/about-cta-section.jpg";
  const videoUrl = getSafeExternalUrl(content.spotlight_video_url);

  useEffect(() => {
    if (!videoModalOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setVideoModalOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [videoModalOpen]);

  const activeBenefits = MEMBERSHIP_BENEFITS[audience];

  return (
    <section className="relative px-5 py-16 text-white sm:px-8 md:py-24 lg:px-0">
      <div className="mx-auto w-full max-w-6xl">
        {/* ── About 9 Top Tier: Centered Editorial Mission Statement ── */}
        <header className="mx-auto max-w-3xl text-center">
          <h2 className="text-3xl font-bold leading-tight tracking-tight text-white sm:text-4xl lg:text-5xl">
            {content.spotlight_title}
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-white/65 sm:text-base sm:leading-7">
            {content.spotlight_description}
          </p>
        </header>

        {/* ── About 9 Middle Tier: Full-Width Panoramic Spotlight / Film Card ── */}
        <div className="group relative mt-10 aspect-[16/9] max-h-[460px] w-full overflow-hidden rounded-[20px] border border-white/12 bg-[#040c24] shadow-2xl sm:aspect-[21/9]">
          <Image
            src={spotlightImg}
            alt="IEEE SVU Student Branch community highlight"
            fill
            unoptimized={spotlightImg.startsWith("http")}
            className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.02]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#02040a]/75 via-[#02040a]/30 to-[#02040a]/45" />

          {/* Centered Floating Glassmorphic Pill (About 9 signature motif) */}
          <div className="absolute inset-0 flex items-center justify-center p-4">
            {videoUrl ? (
              <button
                type="button"
                onClick={() => setVideoModalOpen(true)}
                className="inline-flex cursor-pointer items-center gap-3.5 rounded-full border border-white/20 bg-black/65 py-2.5 pr-6 pl-3 text-left text-white shadow-xl backdrop-blur-md transition-all duration-200 hover:scale-[1.03] hover:border-white/35 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#02040a]">
                  <Play
                    className="ml-0.5 h-4 w-4 fill-current"
                    aria-hidden="true"
                  />
                </span>
                <span>
                  <span className="block text-sm font-semibold leading-tight text-white">
                    {content.spotlight_video_label || "Watch branch highlight"}
                  </span>
                  <span className="mt-0.5 block text-xs text-white/60">
                    {content.spotlight_video_duration || "2 min"}
                  </span>
                </span>
              </button>
            ) : (
              <Link
                href="/gallery"
                className="inline-flex items-center gap-3.5 rounded-full border border-white/20 bg-black/65 py-2.5 pr-6 pl-3 text-left text-white shadow-xl backdrop-blur-md transition-all duration-200 hover:scale-[1.03] hover:border-primary-blue/60 hover:bg-black/80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-[#02040a]">
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </span>
                <span>
                  <span className="block text-sm font-semibold leading-tight text-white">
                    {content.spotlight_video_label || "Explore branch events"}
                  </span>
                  <span className="mt-0.5 block text-xs text-white/60">
                    Workshops, hackathons &amp; PLUS!
                  </span>
                </span>
              </Link>
            )}
          </div>
        </div>

        {/* ── About 9 Bottom Tier: Clean Hairline-Ruled 3-Column Stat Bar ── */}
        <div className="mt-10 grid grid-cols-1 gap-8 sm:grid-cols-3 sm:gap-10">
          {impactStats.slice(0, 3).map((stat) => (
            <div
              key={`${stat.value}-${stat.label}`}
              className="border-t border-white/15 pt-5"
            >
              <p className="text-4xl font-bold tracking-tight tabular-nums text-white sm:text-5xl">
                {stat.value}
              </p>
              <p className="mt-2.5 text-sm leading-relaxed text-white/60">
                {stat.label}
              </p>
            </div>
          ))}
        </div>

        {/* ── Technical Action Tracks & Served Departments (PDF Pages 4, 9–10) ── */}
        {actionTracks.length > 0 && (
          <div className="mt-16 border-t border-white/10 pt-14">
            <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
              <div>
                <div className="inline-flex items-center gap-3">
                  <span
                    aria-hidden="true"
                    className="h-px w-8 bg-primary-blue"
                  />
                  <p className="text-xs font-semibold tracking-[0.18em] text-blue-300/90 uppercase">
                    Technical Tracks &amp; Actions
                  </p>
                </div>
                <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                  Workshops, seminars &amp; industrial visits
                </h3>
              </div>
              {departments.length > 0 && (
                <ul className="flex flex-wrap items-center gap-x-3.5 gap-y-1.5 border-l-2 border-primary-blue/65 pl-3.5 text-xs font-medium text-white/70">
                  {departments.map((dept, index) => (
                    <li key={dept} className="inline-flex items-center gap-3.5">
                      {index > 0 && (
                        <span
                          aria-hidden="true"
                          className="h-3 w-px bg-white/15"
                        />
                      )}
                      <span>{dept}</span>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="mt-8 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
              {actionTracks.map((track) => (
                <div
                  key={track.title}
                  className="flex flex-col justify-between border-l-2 border-white/15 bg-white/[0.02] py-3.5 pr-4 pl-4 transition-colors hover:border-primary-blue hover:bg-white/[0.04]"
                >
                  <div>
                    <div className="flex items-baseline justify-between gap-2 border-b border-white/10 pb-2.5">
                      <h4 className="text-sm font-semibold text-white">
                        {track.title}
                      </h4>
                      <span className="shrink-0 font-mono text-xs font-semibold tabular-nums text-blue-300">
                        {track.sessions}
                      </span>
                    </div>
                    <p className="mt-3 text-xs leading-relaxed text-white/55">
                      {track.topics}
                    </p>
                  </div>
                  {track.trainees && (
                    <p className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-primary-yellow/85">
                      <Users className="h-3.5 w-3.5" aria-hidden="true" />
                      {track.trainees} participants
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ── Why IEEE Membership Matters (IEEE SVU SB PDF Pages 13–14) ── */}
        <div className="mt-20 border-t border-white/10 pt-14">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div>
              <div className="inline-flex items-center gap-3">
                <span
                  aria-hidden="true"
                  className="h-px w-8 bg-primary-yellow"
                />
                <p className="text-xs font-semibold tracking-[0.18em] text-primary-yellow uppercase">
                  IEEE Membership Value
                </p>
              </div>
              <h3 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
                {activeBenefits.subtitle}
              </h3>
            </div>

            <div
              role="tablist"
              aria-label="Membership benefit audiences"
              className="flex flex-wrap items-center gap-6 border-b border-white/12"
            >
              {(["students", "professors", "branch"] as const).map((key) => {
                const active = audience === key;
                return (
                  <button
                    key={key}
                    role="tab"
                    type="button"
                    aria-selected={active}
                    onClick={() => setAudience(key)}
                    className={`relative cursor-pointer pb-2.5 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
                      active
                        ? "text-white after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-primary-yellow"
                        : "text-white/55 hover:text-white/85"
                    }`}
                  >
                    {MEMBERSHIP_BENEFITS[key].label}
                  </button>
                );
              })}
            </div>
          </div>

          <ul className="mt-8 grid grid-cols-1 gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
            {activeBenefits.items.map((benefit) => (
              <li
                key={benefit}
                className="flex items-start gap-2.5 border-l border-white/15 py-1.5 pl-3.5 text-sm leading-relaxed text-white/85"
              >
                <CheckCircle2
                  className="mt-0.5 h-4 w-4 shrink-0 text-primary-blue"
                  aria-hidden="true"
                />
                <span>{benefit}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>

      {/* Video Lightbox Modal (when spotlight_video_url is configured) */}
      {videoModalOpen && videoUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Branch highlight video"
          onClick={() => setVideoModalOpen(false)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-4xl overflow-hidden rounded-2xl border border-white/15 bg-[#02040a] shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setVideoModalOpen(false)}
              aria-label="Close video"
              className="absolute top-3 right-3 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/75 text-white hover:bg-black"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="aspect-video w-full">
              {/\.(mp4|webm)(\?.*)?$/i.test(videoUrl) ? (
                <video
                  src={videoUrl}
                  controls
                  autoPlay
                  className="h-full w-full"
                />
              ) : (
                <iframe
                  src={videoUrl}
                  title="IEEE SVU SB branch highlight"
                  allow="autoplay; fullscreen; picture-in-picture"
                  allowFullScreen
                  className="h-full w-full border-0"
                />
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
