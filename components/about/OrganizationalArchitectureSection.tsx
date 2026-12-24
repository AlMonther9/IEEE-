"use client";

import { useEffect, useState, type JSX } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronRight,
  Compass,
  Linkedin,
  Sparkles,
  UserCheck,
  Users,
  X,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { getCommitteeIcon } from "@/lib/committee-icons";
import type {
  AboutPageContent,
  BoardLeader,
  BoardSlotKey,
  Committee,
} from "@/types/database.types";

interface ExecutiveSlotDef {
  slotKey: Exclude<BoardSlotKey, "chairman">;
  defaultRoleTitle: string;
  matchPattern: RegExp;
  branchTag: string;
}

const EXECUTIVE_SLOTS: ExecutiveSlotDef[] = [
  {
    slotKey: "vice_technical",
    defaultRoleTitle: "Vice Technical",
    matchPattern: /vice[\s-]*(?:chair\s*)?tech(?!.*non)/i,
    branchTag: "Technical Operations",
  },
  {
    slotKey: "vice_non_technical",
    defaultRoleTitle: "Vice Non-Technical",
    matchPattern: /non[\s-]*tech/i,
    branchTag: "Operations & Outreach",
  },
  {
    slotKey: "web_master",
    defaultRoleTitle: "Web Master",
    matchPattern: /web\s*master/i,
    branchTag: "Digital Platform",
  },
  {
    slotKey: "secretary",
    defaultRoleTitle: "Secretary",
    matchPattern: /secretar/i,
    branchTag: "Governance & Records",
  },
  {
    slotKey: "treasurer",
    defaultRoleTitle: "Treasurer",
    matchPattern: /treasur/i,
    branchTag: "Finance & Budgeting",
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "IE";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getSafeExternalUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^[a-z0-9-]+(\.[a-z0-9-]+)+(\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

function PersonAvatar({
  avatarUrl,
  name,
  sizeClass = "h-12 w-12 text-sm",
  ringClass = "ring-1 ring-white/20",
}: {
  avatarUrl: string | null | undefined;
  name: string;
  sizeClass?: string;
  ringClass?: string;
}) {
  const src = avatarUrl?.trim();
  if (src) {
    return (
      <span
        className={`relative inline-flex shrink-0 overflow-hidden rounded-full bg-[#091536] ${ringClass} ${sizeClass}`}
      >
        <Image
          src={src}
          alt={name}
          fill
          sizes="80px"
          unoptimized
          className="object-cover object-top"
        />
      </span>
    );
  }

  return (
    <span
      aria-hidden="true"
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#13265c] to-[#081230] font-semibold tracking-wide text-blue-100 ${ringClass} ${sizeClass}`}
    >
      {getInitials(name)}
    </span>
  );
}

interface LightboxPerson {
  name: string;
  roleTitle: string;
  subtitle?: string | null;
  avatarUrl: string;
  linkedinUrl?: string | null;
}

function OrgPersonCard({
  name,
  roleTitle,
  subtitle,
  avatarUrl,
  linkedinUrl,
  featured = false,
  isPlaceholder = false,
  onOpenPhoto,
}: {
  name: string;
  roleTitle: string;
  subtitle?: string | null;
  avatarUrl?: string | null;
  linkedinUrl?: string | null;
  featured?: boolean;
  isPlaceholder?: boolean;
  onOpenPhoto?: (person: LightboxPerson) => void;
}) {
  const safeLinkedin = getSafeExternalUrl(linkedinUrl);
  const trimmedAvatar = avatarUrl?.trim() || null;

  return (
    <article
      className={`group relative flex flex-col justify-between rounded-xl border transition-colors duration-200 ${
        featured
          ? "w-full max-w-[380px] border-primary-blue/55 bg-[#07122f]/90 p-5 shadow-[0_16px_40px_rgba(2,4,10,0.55),inset_0_1px_0_rgba(255,255,255,0.14)] backdrop-blur-md"
          : "w-full border-white/12 bg-[#060f28]/80 p-4 shadow-[0_10px_28px_rgba(2,4,10,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] backdrop-blur-md hover:border-primary-blue/45 hover:bg-[#081434]/90"
      }`}
    >
      {/* Top hairline accent for featured root node */}
      {featured && (
        <span
          aria-hidden="true"
          className="absolute inset-x-4 top-0 h-[2px] bg-gradient-to-r from-transparent via-primary-blue to-transparent"
        />
      )}

      <div className="flex items-center gap-4">
        {trimmedAvatar && onOpenPhoto ? (
          <button
            type="button"
            onClick={() =>
              onOpenPhoto({
                name,
                roleTitle,
                subtitle,
                avatarUrl: trimmedAvatar,
                linkedinUrl: safeLinkedin,
              })
            }
            aria-label={`View ${name}'s photo`}
            title="Click to enlarge photo"
            className="inline-flex shrink-0 cursor-zoom-in rounded-full leading-none transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue focus-visible:ring-offset-2 focus-visible:ring-offset-[#060f28]"
          >
            <PersonAvatar
              avatarUrl={trimmedAvatar}
              name={name}
              sizeClass={
                featured
                  ? "h-20 w-20 text-lg sm:h-24 sm:w-24 sm:text-xl"
                  : "h-16 w-16 text-sm sm:h-[72px] sm:w-[72px] sm:text-base"
              }
              ringClass={
                featured
                  ? "ring-2 ring-primary-blue/80 hover:ring-primary-yellow/80"
                  : "ring-1 ring-white/20 group-hover:ring-primary-blue/70"
              }
            />
          </button>
        ) : (
          <PersonAvatar
            avatarUrl={trimmedAvatar}
            name={name}
            sizeClass={
              featured
                ? "h-20 w-20 text-lg sm:h-24 sm:w-24 sm:text-xl"
                : "h-16 w-16 text-sm sm:h-[72px] sm:w-[72px] sm:text-base"
            }
            ringClass={
              featured
                ? "ring-2 ring-primary-blue/80"
                : "ring-1 ring-white/20 group-hover:ring-primary-blue/60"
            }
          />
        )}

        <div className="min-w-0 flex-1 text-left">
          <h3
            className={`truncate font-semibold leading-snug ${
              isPlaceholder ? "text-white/75" : "text-white"
            } ${featured ? "text-[16px]" : "text-[14px]"}`}
          >
            {name}
          </h3>
          <p className="mt-0.5 truncate text-[12px] font-medium text-blue-300/90">
            {roleTitle}
          </p>
        </div>
      </div>

      {(subtitle || safeLinkedin) && (
        <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/10 pt-2.5 text-[11px] text-white/55">
          <span className="truncate">{subtitle ?? ""}</span>
          <div className="flex shrink-0 items-center gap-2.5">
            {safeLinkedin && (
              <a
                href={safeLinkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Visit ${name}'s LinkedIn profile`}
                className="group/li inline-flex min-h-[28px] items-center gap-1.5 text-xs font-medium text-blue-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue rounded-sm"
              >
                <Linkedin className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span className="underline decoration-blue-400/50 underline-offset-4 group-hover/li:decoration-white">
                  LinkedIn
                </span>
                <ArrowUpRight
                  className="h-3 w-3 shrink-0 transition-transform duration-150 group-hover/li:translate-x-0.5 group-hover/li:-translate-y-0.5 motion-reduce:transition-none motion-reduce:transform-none"
                  aria-hidden="true"
                />
              </a>
            )}
            {featured && (
              <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-primary-yellow" />
            )}
          </div>
        </div>
      )}
    </article>
  );
}

export default function OrganizationalArchitectureSection({
  content,
  leaders,
  committees,
  isAuthenticated,
  isMember,
}: {
  content: AboutPageContent;
  leaders: BoardLeader[];
  committees: Committee[];
  isAuthenticated: boolean;
  isMember: boolean;
}): JSX.Element {
  const router = useRouter();
  const reducedMotion = Boolean(useReducedMotion());
  const [selectedCommitteeId, setSelectedCommitteeId] = useState<string | null>(
    null
  );
  const [lightboxPerson, setLightboxPerson] = useState<LightboxPerson | null>(
    null
  );

  useEffect(() => {
    if (!lightboxPerson) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setLightboxPerson(null);
    };
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [lightboxPerson]);

  const selectedCommittee =
    committees.find((c) => c.id === selectedCommitteeId) ?? null;

  // Resolve Chairman + the 4 canonical Executive Board officers:
  // Vice Technical, Vice Non-Technical, Web Master, Secretary
  const usedIds = new Set<string>();

  const chairmanLeader =
    leaders.find((l) => l.slot_key === "chairman") ??
    leaders.find((l) => l.tier === "chairman") ??
    null;
  if (chairmanLeader) usedIds.add(chairmanLeader.id);

  const executiveSlotEntries = EXECUTIVE_SLOTS.map((slot) => {
    const matched =
      leaders.find((l) => !usedIds.has(l.id) && l.slot_key === slot.slotKey) ??
      leaders.find(
        (l) => !usedIds.has(l.id) && slot.matchPattern.test(l.role_title)
      ) ??
      null;
    if (matched) usedIds.add(matched.id);
    return { slot, leader: matched };
  });

  const extraExecutives = leaders.filter(
    (l) => !usedIds.has(l.id) && l.tier !== "chairman"
  );

  const totalOfficers = executiveSlotEntries.length + extraExecutives.length;

  const selectedWhatWeDo = selectedCommittee
    ? (Array.isArray(selectedCommittee.what_we_do) &&
      selectedCommittee.what_we_do.length > 0
        ? selectedCommittee.what_we_do
        : Array.isArray(selectedCommittee.tasks)
          ? selectedCommittee.tasks
          : []
      ).filter((t) => t.trim().length > 0)
    : [];
  const selectedWhoCanJoin = selectedCommittee?.who_can_join?.trim() || "";
  const selectedWhatYouLearn =
    selectedCommittee && Array.isArray(selectedCommittee.what_you_learn)
      ? selectedCommittee.what_you_learn.filter((t) => t.trim().length > 0)
      : [];
  const selectedActivities =
    selectedCommittee && Array.isArray(selectedCommittee.activities_experience)
      ? selectedCommittee.activities_experience.filter(
          (t) => t.trim().length > 0
        )
      : [];
  const selectedCareerGrowth = selectedCommittee?.career_growth?.trim() || "";
  const canJoinSelected =
    Boolean(selectedCommittee?.accepting_members) && !isMember;

  return (
    <section className="relative px-4 pb-20 pt-14 text-white sm:px-6 md:pb-24 md:pt-16 lg:px-0">
      <div className="mx-auto w-full max-w-6xl">
        {/* Editorial Section Header */}
        <header className="max-w-2xl text-left">
          <div className="inline-flex items-center gap-3">
            <span aria-hidden="true" className="h-px w-8 bg-primary-blue" />
            <p className="text-xs font-semibold tracking-[0.18em] text-blue-300/90 uppercase">
              Leadership &amp; Committees
            </p>
          </div>
          <h2 className="mt-3 text-3xl font-bold leading-tight tracking-tight text-white md:text-4xl lg:text-5xl">
            {content.architecture_title}
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-white/65 md:text-base">
            {content.architecture_subtitle}
          </p>
        </header>

        {/* Split Org-Chart Workbench (Dribbble Org-Chart inspired) */}
        <div className="mt-10 grid grid-cols-1 overflow-hidden rounded-2xl border border-white/12 bg-[#040a1d]/80 shadow-[0_24px_60px_rgba(2,4,10,0.55)] backdrop-blur-xl lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* ── LEFT PANEL: Committees Directory ── */}
          <aside className="flex flex-col border-b border-white/10 bg-[#030818]/90 lg:border-r lg:border-b-0">
            <div className="border-b border-white/10 px-5 py-4">
              <p className="text-[11px] font-semibold tracking-[0.16em] text-blue-300/85 uppercase">
                Committees
              </p>
              <p className="mt-0.5 text-xs text-white/50">
                {committees.length} active committees · Select to inspect
              </p>
            </div>

            <ul
              aria-label="IEEE SVU SB Committees"
              className="flex max-h-[340px] flex-col divide-y divide-white/[0.06] overflow-y-auto lg:max-h-[640px]"
            >
              {committees.map((committee) => {
                const isSelected = selectedCommitteeId === committee.id;
                const displayName =
                  committee.full_name?.trim() || committee.name;
                const CommitteeIcon = getCommitteeIcon(committee);

                return (
                  <li key={committee.id}>
                    <button
                      type="button"
                      onClick={() =>
                        setSelectedCommitteeId(isSelected ? null : committee.id)
                      }
                      aria-pressed={isSelected}
                      className={`group flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-blue ${
                        isSelected
                          ? "border-l-2 border-primary-blue bg-white/[0.07] text-white"
                          : "border-l-2 border-transparent text-white/80 hover:bg-white/[0.035] hover:text-white"
                      }`}
                    >
                      <span
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                          isSelected
                            ? "border-primary-blue/80 bg-primary-blue/25 text-blue-200"
                            : "border-[#3a558c]/55 bg-[#14224a]/80 text-[#7ea6ff] group-hover:border-[#5b7cc2]/75 group-hover:text-blue-200"
                        }`}
                        aria-hidden="true"
                      >
                        <CommitteeIcon className="h-4 w-4" />
                      </span>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-semibold text-white">
                            {committee.name}
                          </span>
                          {committee.accepting_members && (
                            <span
                              title="Accepting applications"
                              className="h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400"
                            />
                          )}
                        </div>
                        <p className="truncate text-[11px] text-white/50">
                          {displayName}
                        </p>
                      </div>

                      <ChevronRight
                        className={`h-4 w-4 shrink-0 transition-transform duration-150 ${
                          isSelected
                            ? "translate-x-0.5 text-blue-300"
                            : "text-white/30 group-hover:translate-x-0.5 group-hover:text-white/60"
                        }`}
                        aria-hidden="true"
                      />
                    </button>
                  </li>
                );
              })}
            </ul>

            <div className="mt-auto border-t border-white/10 p-4">
              <button
                type="button"
                onClick={() =>
                  router.push(
                    isAuthenticated
                      ? "/join"
                      : "/create-account?next=/join&reason=team"
                  )
                }
                className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-primary-blue/60 hover:bg-primary-blue/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
              >
                <span>Apply to Join a Committee</span>
                <ArrowUpRight className="h-4 w-4 text-primary-yellow" aria-hidden="true" />
              </button>
            </div>
          </aside>

          {/* ── RIGHT CANVAS: Dot-Grid Org Chart (Officers by default, or Selected Committee Head & Vice) ── */}
          <div className="relative flex min-h-[540px] flex-col bg-[radial-gradient(rgba(148,163,184,0.12)_1px,transparent_1px)] [background-size:20px_20px] p-6 sm:p-8 lg:p-10">
            <AnimatePresence mode="wait">
              {selectedCommittee ? (
                /* ── COMMITTEE LEADERSHIP VIEW (Head -> Vice Head + Join & Overview) ── */
                <motion.div
                  key={`committee-${selectedCommittee.id}`}
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                  className="flex flex-1 flex-col"
                >
                  {/* Top Action Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-5">
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedCommitteeId(null)}
                        className="inline-flex cursor-pointer items-center gap-1.5 text-xs font-medium text-blue-300/90 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                      >
                        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                        Back to Executive Officers
                      </button>
                      <div className="mt-2 flex flex-wrap items-baseline gap-2.5">
                        <h3 className="text-2xl font-bold text-white">
                          {selectedCommittee.name}
                        </h3>
                        {selectedCommittee.full_name &&
                          selectedCommittee.full_name.trim().toLowerCase() !==
                            selectedCommittee.name.trim().toLowerCase() && (
                            <span className="border-l border-white/20 pl-2.5 text-sm text-white/60">
                              {selectedCommittee.full_name}
                            </span>
                          )}
                      </div>
                    </div>

                    <button
                      type="button"
                      disabled={!canJoinSelected}
                      onClick={() => {
                        const targetJoinPath = `/join?committee=${encodeURIComponent(selectedCommittee.id)}`;
                        router.push(
                          isAuthenticated
                            ? targetJoinPath
                            : `/create-account?next=${encodeURIComponent(targetJoinPath)}&reason=team`
                        );
                      }}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-gradient-yellow-cta px-5 py-2.5 text-sm font-bold text-[#02040a] shadow-lg shadow-primary-yellow/15 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow disabled:cursor-not-allowed disabled:opacity-55"
                    >
                      {!selectedCommittee.accepting_members
                        ? "Applications Closed"
                        : isMember
                          ? "Already a Member"
                          : `Join ${selectedCommittee.name}`}
                      {canJoinSelected && (
                        <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                      )}
                    </button>
                  </div>

                  {/* Committee Leadership: Head & Vice Head side-by-side */}
                  <div className="mt-7 grid w-full grid-cols-1 gap-4 sm:grid-cols-2">
                    <OrgPersonCard
                      name={
                        selectedCommittee.head_name?.trim() ||
                        `${selectedCommittee.name} Committee Head`
                      }
                      roleTitle={`Head of ${selectedCommittee.name}`}
                      subtitle={
                        selectedCommittee.head_name?.trim()
                          ? "Committee Leadership"
                          : "Profile photo & name editable in Admin Settings"
                      }
                      avatarUrl={selectedCommittee.head_avatar_url}
                      linkedinUrl={selectedCommittee.head_linkedin_url}
                      isPlaceholder={!selectedCommittee.head_name?.trim()}
                      onOpenPhoto={setLightboxPerson}
                    />

                    <OrgPersonCard
                      name={
                        selectedCommittee.vice_name?.trim() ||
                        `${selectedCommittee.name} Vice Head`
                      }
                      roleTitle={`Vice Head of ${selectedCommittee.name}`}
                      subtitle={
                        selectedCommittee.vice_name?.trim()
                          ? "Committee Operations"
                          : "Profile photo & name editable in Admin Settings"
                      }
                      avatarUrl={selectedCommittee.vice_avatar_url}
                      linkedinUrl={selectedCommittee.vice_linkedin_url}
                      isPlaceholder={!selectedCommittee.vice_name?.trim()}
                      onOpenPhoto={setLightboxPerson}
                    />
                  </div>

                  {/* Committee Details, Stats & Responsibilities */}
                  <div className="mt-8 space-y-6 border-t border-white/10 pt-6">
                    <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                      <p className="max-w-xl text-sm leading-relaxed text-white/75">
                        {selectedCommittee.description?.trim() ||
                          "Committee overview will be updated soon."}
                      </p>

                      {((selectedCommittee.member_count ?? 0) > 0 ||
                        (selectedCommittee.stat_label?.trim() &&
                          selectedCommittee.stat_value?.trim())) && (
                        <div className="flex shrink-0 items-center gap-6 border-l border-white/15 pl-5">
                          {(selectedCommittee.member_count ?? 0) > 0 && (
                            <div>
                              <p className="flex items-center gap-1.5 text-[11px] font-medium text-white/50 uppercase">
                                <Users className="h-3.5 w-3.5 text-primary-yellow" aria-hidden="true" />
                                Members
                              </p>
                              <p className="mt-0.5 text-xl font-bold tabular-nums text-white">
                                {selectedCommittee.member_count}
                              </p>
                            </div>
                          )}
                          {selectedCommittee.stat_label?.trim() &&
                            selectedCommittee.stat_value?.trim() && (
                              <div>
                                <p className="text-[11px] font-medium text-white/50 uppercase">
                                  {selectedCommittee.stat_label}
                                </p>
                                <p className="mt-0.5 text-xl font-bold tabular-nums text-white">
                                  {selectedCommittee.stat_value}
                                </p>
                              </div>
                            )}
                        </div>
                      )}
                    </div>

                    {/* Structured 5-Section Committee Breakdown */}
                    {(selectedWhatWeDo.length > 0 ||
                      selectedWhoCanJoin ||
                      selectedWhatYouLearn.length > 0 ||
                      selectedActivities.length > 0 ||
                      selectedCareerGrowth) && (
                      <div className="space-y-6">
                        {(selectedWhatWeDo.length > 0 ||
                          selectedWhatYouLearn.length > 0) && (
                          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                            {selectedWhatWeDo.length > 0 && (
                              <div>
                                <p className="flex items-center gap-2 border-b border-white/10 pb-2 text-[11px] font-semibold tracking-[0.14em] text-blue-300/90 uppercase">
                                  <Compass className="h-3.5 w-3.5 text-primary-blue" aria-hidden="true" />
                                  What We Do
                                </p>
                                <ul className="mt-3 space-y-2">
                                  {selectedWhatWeDo.map((point) => (
                                    <li
                                      key={point}
                                      className="flex items-start gap-2.5 text-xs leading-relaxed text-white/80"
                                    >
                                      <CheckCircle2
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary-blue"
                                        aria-hidden="true"
                                      />
                                      <span>{point}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}

                            {selectedWhatYouLearn.length > 0 && (
                              <div>
                                <p className="flex items-center gap-2 border-b border-white/10 pb-2 text-[11px] font-semibold tracking-[0.14em] text-primary-yellow/95 uppercase">
                                  <BookOpen className="h-3.5 w-3.5 text-primary-yellow" aria-hidden="true" />
                                  What You Will Learn
                                </p>
                                <ul className="mt-3 space-y-2">
                                  {selectedWhatYouLearn.map((skill) => (
                                    <li
                                      key={skill}
                                      className="flex items-start gap-2.5 text-xs leading-relaxed text-white/80"
                                    >
                                      <Sparkles
                                        className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary-yellow"
                                        aria-hidden="true"
                                      />
                                      <span>{skill}</span>
                                    </li>
                                  ))}
                                </ul>
                              </div>
                            )}
                          </div>
                        )}

                        {selectedActivities.length > 0 && (
                          <div>
                            <p className="flex items-center gap-2 border-b border-white/10 pb-2 text-[11px] font-semibold tracking-[0.14em] text-blue-300/90 uppercase">
                              <Sparkles className="h-3.5 w-3.5 text-blue-400" aria-hidden="true" />
                              Activities &amp; Experience
                            </p>
                            <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {selectedActivities.map((activity) => (
                                <li
                                  key={activity}
                                  className="flex items-start gap-2.5 text-xs leading-relaxed text-white/80"
                                >
                                  <span
                                    aria-hidden="true"
                                    className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-primary-blue"
                                  />
                                  <span>{activity}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}

                        {(selectedWhoCanJoin || selectedCareerGrowth) && (
                          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            {selectedWhoCanJoin && (
                              <div className="border-l-2 border-primary-blue/80 bg-white/[0.025] py-3 pl-4 pr-3">
                                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-blue-300 uppercase">
                                  <UserCheck className="h-3.5 w-3.5 text-primary-blue" aria-hidden="true" />
                                  Who Can Join?
                                </p>
                                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/75">
                                  {selectedWhoCanJoin}
                                </p>
                              </div>
                            )}

                            {selectedCareerGrowth && (
                              <div className="border-l-2 border-primary-yellow/80 bg-white/[0.025] py-3 pl-4 pr-3">
                                <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-primary-yellow uppercase">
                                  <Briefcase className="h-3.5 w-3.5 text-primary-yellow" aria-hidden="true" />
                                  Opportunities &amp; Career Growth
                                </p>
                                <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/75">
                                  {selectedCareerGrowth}
                                </p>
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </motion.div>
              ) : (
                /* ── DEFAULT VIEW: Executive Board Officers Org Chart ── */
                <motion.div
                  key="executive-board"
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, y: -6 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                  className="flex flex-1 flex-col justify-between"
                >
                  <div>
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 pb-4">
                      <div>
                        <p className="text-[11px] font-semibold tracking-[0.16em] text-blue-300/85 uppercase">
                          Executive Board
                        </p>
                        <p className="mt-0.5 text-xs text-white/50">
                          Branch Chairman &amp; {totalOfficers} Executive Officers
                        </p>
                      </div>
                      <span className="border-l-2 border-primary-yellow/75 pl-2.5 text-[11px] font-medium text-white/65">
                        IEEE SVU SB Season
                      </span>
                    </div>

                    {/* Tier 1: Chairman Root Node */}
                    <div className="mt-8 flex flex-col items-center">
                      <OrgPersonCard
                        featured
                        name={chairmanLeader?.full_name || "Chairman"}
                        roleTitle={chairmanLeader?.role_title || "Branch Chairman"}
                        subtitle={`${totalOfficers} Executive Officers · ${committees.length} Committees`}
                        avatarUrl={chairmanLeader?.avatar_url}
                        linkedinUrl={chairmanLeader?.linkedin_url}
                        isPlaceholder={!chairmanLeader}
                        onOpenPhoto={setLightboxPerson}
                      />

                      {/* Crisp Orthogonal Connector Stem -> Bus */}
                      <div
                        aria-hidden="true"
                        className="flex flex-col items-center"
                      >
                        <span className="h-2 w-2 -mt-1 rounded-full border border-primary-blue bg-[#040a1d]" />
                        <span className="h-8 w-px bg-primary-blue/70" />
                      </div>

                      {/* Horizontal Branch Bus (sm+) */}
                      <div
                        aria-hidden="true"
                        className="relative hidden h-6 w-full max-w-[760px] sm:block"
                      >
                        <span className="absolute left-1/4 right-1/4 top-0 h-px bg-white/20" />
                        <span className="absolute left-1/4 top-0 h-6 w-px bg-white/20" />
                        <span className="absolute right-1/4 top-0 h-6 w-px bg-white/20" />
                      </div>

                      {/* Tier 2: Executive Officers Grid */}
                      <div className="grid w-full max-w-[760px] grid-cols-1 gap-4 sm:grid-cols-2">
                        {executiveSlotEntries.map(({ slot, leader }) => (
                          <OrgPersonCard
                            key={slot.slotKey}
                            name={leader?.full_name || slot.defaultRoleTitle}
                            roleTitle={leader?.role_title || slot.defaultRoleTitle}
                            subtitle={slot.branchTag}
                            avatarUrl={leader?.avatar_url}
                            linkedinUrl={leader?.linkedin_url}
                            isPlaceholder={!leader}
                            onOpenPhoto={setLightboxPerson}
                          />
                        ))}
                        {extraExecutives.map((leader) => (
                          <OrgPersonCard
                            key={leader.id}
                            name={leader.full_name}
                            roleTitle={leader.role_title}
                            subtitle="Executive Board"
                            avatarUrl={leader.avatar_url}
                            linkedinUrl={leader.linkedin_url}
                            onOpenPhoto={setLightboxPerson}
                          />
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Subtle Bottom Hint */}
                  <p className="mt-8 border-t border-white/10 pt-4 text-center text-xs text-white/45">
                    Select any committee from the directory to view its Head, Vice
                    Head, and apply to join.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Board / Leadership Portrait Lightbox (portaled to body above z-50 Navbar) */}
      {typeof document !== "undefined" &&
        createPortal(
          <AnimatePresence>
            {lightboxPerson && (
              <motion.div
                key="org-portrait-lightbox"
                role="dialog"
                aria-modal="true"
                aria-label={`${lightboxPerson.name} — ${lightboxPerson.roleTitle}`}
                initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={reducedMotion ? { opacity: 0 } : { opacity: 0 }}
                transition={{ duration: reducedMotion ? 0 : 0.18 }}
                onClick={() => setLightboxPerson(null)}
                className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
              >
                <motion.div
                  initial={reducedMotion ? { scale: 1 } : { scale: 0.94, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  exit={reducedMotion ? { scale: 1 } : { scale: 0.96, opacity: 0 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative w-full max-w-md overflow-hidden rounded-2xl border border-white/15 bg-[#060f28]/95 shadow-[0_28px_80px_rgba(2,4,10,0.85)]"
                >
                  <button
                    type="button"
                    onClick={() => setLightboxPerson(null)}
                    aria-label="Close photo preview"
                    className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                  >
                    <X className="h-5 w-5" aria-hidden="true" />
                  </button>

                  <div className="flex items-center justify-center bg-[#020612]">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={lightboxPerson.avatarUrl}
                      alt={lightboxPerson.name}
                      className="max-h-[65vh] w-full object-contain"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
                    <div className="min-w-0">
                      <p className="border-l-2 border-primary-yellow pl-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-yellow">
                        {lightboxPerson.roleTitle}
                      </p>
                      <h3 className="mt-1 truncate text-lg font-bold text-white">
                        {lightboxPerson.name}
                      </h3>
                      {lightboxPerson.subtitle && (
                        <p className="mt-0.5 truncate text-xs text-white/55">
                          {lightboxPerson.subtitle}
                        </p>
                      )}
                    </div>

                    {lightboxPerson.linkedinUrl && (
                      <a
                        href={lightboxPerson.linkedinUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={`${lightboxPerson.name} LinkedIn`}
                        className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-primary-blue/50 bg-primary-blue/15 px-3.5 text-xs font-semibold text-blue-200 transition hover:bg-primary-blue/25 hover:text-white"
                      >
                        <Linkedin className="h-4 w-4" aria-hidden="true" />
                        LinkedIn
                      </a>
                    )}
                  </div>
                </motion.div>
              </motion.div>
            )}
          </AnimatePresence>,
          document.body
        )}
    </section>
  );
}
