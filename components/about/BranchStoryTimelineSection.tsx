"use client";

import { useEffect, useMemo, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  ChevronLeft,
  ChevronRight,
  Cpu,
  Users,
  X,
} from "lucide-react";
import {
  parseActionTracks,
  type AboutActionTrack,
} from "@/services/about.service";
import type { AboutMilestone, AboutPageContent } from "@/types/database.types";

type EraFilter = "all" | "robotics" | "plus";

export function BranchStoryTimelineSection({
  content,
  milestones,
}: {
  content: AboutPageContent;
  milestones: AboutMilestone[];
}) {
  const [eraFilter, setEraFilter] = useState<EraFilter>("all");
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxItem, setLightboxItem] = useState<AboutMilestone | null>(null);

  const actionTracks: AboutActionTrack[] = useMemo(
    () => parseActionTracks(content.action_tracks),
    [content.action_tracks]
  );

  const departments = Array.isArray(content.story_departments)
    ? content.story_departments.filter((d) => d.trim().length > 0)
    : [];

  const filteredMilestones = useMemo(() => {
    if (eraFilter === "all") return milestones;
    if (eraFilter === "robotics") {
      return milestones.filter(
        (m) => m.category === "milestone" || m.category === "robotics"
      );
    }
    return milestones.filter(
      (m) => m.category === "plus" || m.category === "event"
    );
  }, [eraFilter, milestones]);

  const safeActiveIndex = Math.min(
    activeIndex,
    Math.max(0, filteredMilestones.length - 1)
  );

  useEffect(() => {
    if (!lightboxItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxItem(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxItem]);

  return (
    <section className="relative bg-gradient-main px-5 py-16 text-white sm:px-8 md:py-24 lg:px-0">
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-12 lg:grid-cols-[minmax(0,0.88fr)_minmax(0,1.12fr)] lg:gap-16">
        {/* ── Left Sticky Editorial Column (About 11 + About 15 inspired) ── */}
        <div className="lg:sticky lg:top-28 lg:self-start">
          {content.story_eyebrow && (
            <span className="inline-flex items-center gap-2 rounded-full border border-primary-blue/35 bg-primary-blue/10 px-3.5 py-1 text-xs font-semibold tracking-wide text-blue-300">
              {content.story_eyebrow}
            </span>
          )}

          <h2 className="mt-4 text-3xl font-extrabold leading-[1.12] tracking-tight text-white sm:text-4xl lg:text-[44px]">
            {content.story_title}
          </h2>

          <p className="mt-4 text-sm leading-relaxed text-white/70 sm:text-base sm:leading-7">
            {content.story_description}
          </p>

          {/* Department pills (About 11 tag-chip motif) */}
          {departments.length > 0 && (
            <div className="mt-6 flex flex-wrap gap-2">
              {departments.map((dept) => (
                <span
                  key={dept}
                  className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-xs font-medium text-white/80"
                >
                  {dept}
                </span>
              ))}
            </div>
          )}

          {/* Clean CTA pill (About 11 diagonal-arrow pill) */}
          <div className="mt-7">
            <Link
              href="/events"
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-medium text-white transition-colors hover:border-primary-blue/60 hover:bg-primary-blue/20 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
            >
              Explore upcoming events
              <ArrowUpRight className="h-4 w-4 text-blue-300" aria-hidden="true" />
            </Link>
          </div>

          {/* Borderless 2-stat row (About 11) */}
          <div className="mt-8 grid grid-cols-2 gap-6 border-t border-white/10 pt-7">
            <div>
              <p className="text-3xl font-bold tabular-nums text-white sm:text-4xl">
                10+
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/55">
                Years active since Nov 2013
              </p>
            </div>
            <div>
              <p className="text-3xl font-bold tabular-nums text-white sm:text-4xl">
                100+
              </p>
              <p className="mt-1 text-xs leading-relaxed text-white/55">
                Partners, sponsors &amp; chapters
              </p>
            </div>
          </div>

          {/* Technical Tracks & Actions (IEEE SVU SB PDF Pages 9–10) */}
          {actionTracks.length > 0 && (
            <div className="mt-9">
              <p className="text-[11px] font-semibold tracking-[0.18em] text-white/50 uppercase">
                Technical Tracks &amp; Actions
              </p>
              <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {actionTracks.map((track) => (
                  <div
                    key={track.title}
                    className="rounded-xl border border-white/10 bg-white/[0.03] p-3.5 transition-colors hover:border-primary-blue/35 hover:bg-white/[0.05]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="text-xs font-semibold text-white">
                        {track.title}
                      </h3>
                      <span className="inline-flex items-center gap-1 rounded-full bg-primary-blue/15 px-2 py-0.5 text-[11px] font-semibold text-blue-300">
                        <Cpu className="h-3 w-3" aria-hidden="true" />
                        {track.sessions}
                      </span>
                    </div>
                    <p className="mt-1.5 text-[11px] leading-relaxed text-white/55">
                      {track.topics}
                    </p>
                    {track.trainees && (
                      <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-medium text-primary-yellow/85">
                        <Users className="h-3 w-3" aria-hidden="true" />
                        {track.trainees} participants
                      </p>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Right Column: Drawn Chronological Timeline (About 11 + About 15 scrubber) ── */}
        <div>
          {/* Interactive Era Filter + Scrubber Transport Dock (About 15 inspired) */}
          <div className="mb-8 flex flex-wrap items-center justify-between gap-3">
            <div
              role="tablist"
              aria-label="Filter branch timeline by era"
              className="inline-flex flex-wrap items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] p-1"
            >
              {(
                [
                  { id: "all", label: "All History" },
                  { id: "robotics", label: "2013–2020" },
                  { id: "plus", label: "PLUS! Editions" },
                ] as const
              ).map((tab) => {
                const selected = eraFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    role="tab"
                    type="button"
                    aria-selected={selected}
                    onClick={() => {
                      setEraFilter(tab.id);
                      setActiveIndex(0);
                    }}
                    className={`cursor-pointer rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue ${
                      selected
                        ? "bg-primary-blue text-white shadow-sm"
                        : "text-white/60 hover:text-white"
                    }`}
                  >
                    {tab.label}
                  </button>
                );
              })}
            </div>

            {filteredMilestones.length > 1 && (
              <div className="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  aria-label="Highlight previous milestone"
                  disabled={safeActiveIndex <= 0}
                  onClick={() => setActiveIndex((i) => Math.max(0, i - 1))}
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/75 transition-colors hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[46px] text-center text-xs font-medium tabular-nums text-white/55">
                  {safeActiveIndex + 1} / {filteredMilestones.length}
                </span>
                <button
                  type="button"
                  aria-label="Highlight next milestone"
                  disabled={safeActiveIndex >= filteredMilestones.length - 1}
                  onClick={() =>
                    setActiveIndex((i) =>
                      Math.min(filteredMilestones.length - 1, i + 1)
                    )
                  }
                  className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border border-white/12 bg-white/[0.04] text-white/75 transition-colors hover:border-white/30 hover:text-white disabled:cursor-not-allowed disabled:opacity-35"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            )}
          </div>

          {/* Vertical Drawn Timeline Spine */}
          <ol className="relative space-y-8 pl-7 before:absolute before:top-2 before:bottom-2 before:left-[7px] before:w-px before:bg-gradient-to-b before:from-primary-blue/90 before:via-primary-blue/40 before:to-primary-yellow/60">
            {filteredMilestones.map((item, idx) => {
              const isHighlighted = idx === safeActiveIndex;
              const isPlus = item.category === "plus";
              const tags = Array.isArray(item.tags)
                ? item.tags.filter((t) => t.trim().length > 0)
                : [];

              return (
                <motion.li
                  key={item.id}
                  initial={{ opacity: 0, y: 14 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.25 }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  onMouseEnter={() => setActiveIndex(idx)}
                  className="relative"
                >
                  {/* Milestone spine node */}
                  <span
                    aria-hidden="true"
                    className={`absolute top-1.5 -left-[25px] flex h-3.5 w-3.5 items-center justify-center rounded-full border transition-all duration-200 ${
                      isHighlighted
                        ? isPlus
                          ? "scale-110 border-primary-yellow bg-primary-yellow shadow-[0_0_12px_rgba(251,191,36,0.7)]"
                          : "scale-110 border-blue-300 bg-primary-blue shadow-[0_0_12px_rgba(37,55,243,0.75)]"
                        : "border-white/40 bg-[#040a1d]"
                    }`}
                  />

                  <div
                    className={`rounded-2xl border p-5 transition-colors duration-200 ${
                      isHighlighted
                        ? "border-primary-blue/40 bg-white/[0.04]"
                        : "border-white/8 bg-white/[0.015] hover:border-white/15"
                    }`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-semibold tracking-wider text-blue-300/90 uppercase">
                          {item.year_label}
                        </p>
                        <h3 className="mt-0.5 text-lg font-bold text-white sm:text-xl">
                          {item.title}
                        </h3>
                      </div>

                      {(item.attendees_label || item.teams_label) && (
                        <div className="flex flex-wrap items-center gap-1.5">
                          {item.attendees_label && (
                            <span className="rounded-full border border-primary-blue/30 bg-primary-blue/15 px-2.5 py-0.5 text-[11px] font-semibold text-blue-200">
                              {item.attendees_label}
                            </span>
                          )}
                          {item.teams_label && (
                            <span className="rounded-full border border-primary-yellow/30 bg-primary-yellow/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary-yellow">
                              {item.teams_label}
                            </span>
                          )}
                        </div>
                      )}
                    </div>

                    <p className="mt-2.5 text-sm leading-relaxed text-white/70">
                      {item.description}
                    </p>

                    {/* Optional uploaded photo with About 14 Polaroid-style inspect lightbox */}
                    {item.image_url?.trim() && (
                      <button
                        type="button"
                        onClick={() => setLightboxItem(item)}
                        className="group relative mt-4 block aspect-[16/9] w-full cursor-pointer overflow-hidden rounded-xl border border-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                        aria-label={`Inspect photo for ${item.title}`}
                      >
                        <Image
                          src={item.image_url}
                          alt={item.title}
                          fill
                          unoptimized={item.image_url.startsWith("http")}
                          className="object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                        />
                        <span className="absolute right-3 bottom-3 rounded-full bg-black/65 px-2.5 py-1 text-[11px] font-medium text-white/85 backdrop-blur-sm">
                          Inspect
                        </span>
                      </button>
                    )}

                    {/* Pill tags (About 11 motif) */}
                    {tags.length > 0 && (
                      <div className="mt-3.5 flex flex-wrap gap-1.5">
                        {tags.map((tag) => (
                          <span
                            key={tag}
                            className="rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-medium text-white/65"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </motion.li>
              );
            })}
          </ol>
        </div>
      </div>

      {/* About 14-inspired Framed Photo Inspection Lightbox */}
      {lightboxItem?.image_url && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={lightboxItem.title}
          onClick={() => setLightboxItem(null)}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-4 backdrop-blur-md"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-2xl overflow-hidden rounded-2xl border border-white/15 bg-[#07112b] p-3 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setLightboxItem(null)}
              aria-label="Close photo preview"
              className="absolute top-5 right-5 z-10 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-black/70 text-white/85 backdrop-blur hover:bg-black hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-xl">
              <Image
                src={lightboxItem.image_url}
                alt={lightboxItem.title}
                fill
                unoptimized={lightboxItem.image_url.startsWith("http")}
                className="object-cover"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 px-2 pt-3 pb-1">
              <div>
                <p className="text-base font-bold text-white">
                  {lightboxItem.title}
                </p>
                <p className="text-xs text-white/60">
                  {lightboxItem.year_label}
                  {lightboxItem.attendees_label
                    ? ` · ${lightboxItem.attendees_label}`
                    : ""}
                  {lightboxItem.teams_label
                    ? ` · ${lightboxItem.teams_label}`
                    : ""}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

