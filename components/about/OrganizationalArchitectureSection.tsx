"use client";

import { createElement, useEffect, useRef, useState, type JSX } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  ChevronLeft,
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
import { getCommitteeViceHeads } from "@/services/committees.service";
import MarkdownContent from "@/components/ui/MarkdownContent";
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

function getCommitteeSections(committee: Committee) {
  const whatWeDo = (
    Array.isArray(committee.what_we_do) && committee.what_we_do.length > 0
      ? committee.what_we_do
      : Array.isArray(committee.tasks)
        ? committee.tasks
        : []
  ).filter((t) => t.trim().length > 0);

  const whoCanJoin = committee.who_can_join?.trim() || "";
  const whatYouLearn = Array.isArray(committee.what_you_learn)
    ? committee.what_you_learn.filter((t) => t.trim().length > 0)
    : [];
  const activities = Array.isArray(committee.activities_experience)
    ? committee.activities_experience.filter((t) => t.trim().length > 0)
    : [];
  const careerGrowth = committee.career_growth?.trim() || "";

  return { whatWeDo, whoCanJoin, whatYouLearn, activities, careerGrowth };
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
          sizes="96px"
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
                className="group/li inline-flex min-h-[28px] items-center gap-1.5 rounded-sm text-xs font-medium text-blue-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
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

/** Compact side-by-side vertical portrait card for the mobile Committee Sheet */
function MobileLeaderPortraitCard({
  name,
  roleLabel,
  roleTitle,
  avatarUrl,
  linkedinUrl,
  isPlaceholder,
  onOpenPhoto,
}: {
  name: string;
  roleLabel: string;
  roleTitle: string;
  avatarUrl?: string | null;
  linkedinUrl?: string | null;
  isPlaceholder?: boolean;
  onOpenPhoto: (person: LightboxPerson) => void;
}) {
  const safeLinkedin = getSafeExternalUrl(linkedinUrl);
  const trimmedAvatar = avatarUrl?.trim() || null;

  return (
    <article className="flex flex-col items-center rounded-xl border border-white/12 bg-[#07122f]/80 px-3 py-4 text-center shadow-[0_8px_24px_rgba(2,4,10,0.4)]">
      {trimmedAvatar ? (
        <button
          type="button"
          onClick={() =>
            onOpenPhoto({
              name,
              roleTitle,
              avatarUrl: trimmedAvatar,
              linkedinUrl: safeLinkedin,
            })
          }
          aria-label={`View ${name}'s photo`}
          className="inline-flex shrink-0 cursor-zoom-in rounded-full leading-none transition-transform duration-200 active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
        >
          <PersonAvatar
            avatarUrl={trimmedAvatar}
            name={name}
            sizeClass="h-[72px] w-[72px] text-base"
            ringClass="ring-2 ring-primary-blue/70"
          />
        </button>
      ) : (
        <PersonAvatar
          avatarUrl={trimmedAvatar}
          name={name}
          sizeClass="h-[72px] w-[72px] text-base"
          ringClass="ring-1 ring-white/20"
        />
      )}

      <span className="mt-3 border-b border-primary-blue/50 pb-0.5 text-[10px] font-semibold tracking-[0.14em] text-blue-300 uppercase">
        {roleLabel}
      </span>
      <h3
        className={`mt-1.5 line-clamp-2 text-[13px] font-semibold leading-snug ${
          isPlaceholder ? "text-white/70" : "text-white"
        }`}
      >
        {name}
      </h3>

      {safeLinkedin && (
        <a
          href={safeLinkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`Visit ${name}'s LinkedIn profile`}
          className="mt-2 inline-flex min-h-[30px] items-center gap-1 rounded-sm text-[11px] font-medium text-blue-300 transition hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
        >
          <Linkedin className="h-3 w-3 shrink-0" aria-hidden="true" />
          <span className="underline decoration-blue-400/50 underline-offset-4">
            LinkedIn
          </span>
          <ArrowUpRight className="h-3 w-3 shrink-0" aria-hidden="true" />
        </a>
      )}
    </article>
  );
}

/** Shared structured committee overview + 5 rich sections */
function CommitteeDetailsBody({ committee }: { committee: Committee }) {
  const { whatWeDo, whoCanJoin, whatYouLearn, activities, careerGrowth } =
    getCommitteeSections(committee);

  const hasRichSections =
    whatWeDo.length > 0 ||
    Boolean(whoCanJoin) ||
    whatYouLearn.length > 0 ||
    activities.length > 0 ||
    Boolean(careerGrowth);

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <MarkdownContent
          content={committee.description}
          fallback="Committee overview will be updated soon."
          tone="dark"
          className="max-w-xl"
        />

        {((committee.member_count ?? 0) > 0 ||
          (committee.stat_label?.trim() && committee.stat_value?.trim())) && (
          <div className="flex shrink-0 items-center gap-6 border-l border-white/15 pl-4 sm:pl-5">
            {(committee.member_count ?? 0) > 0 && (
              <div>
                <p className="flex items-center gap-1.5 text-[11px] font-medium text-white/50 uppercase">
                  <Users
                    className="h-3.5 w-3.5 text-primary-yellow"
                    aria-hidden="true"
                  />
                  Members
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-white">
                  {committee.member_count}
                </p>
              </div>
            )}
            {committee.stat_label?.trim() && committee.stat_value?.trim() && (
              <div>
                <p className="text-[11px] font-medium text-white/50 uppercase">
                  {committee.stat_label}
                </p>
                <p className="mt-0.5 text-xl font-bold tabular-nums text-white">
                  {committee.stat_value}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {hasRichSections && (
        <div className="space-y-6">
          {(whatWeDo.length > 0 || whatYouLearn.length > 0) && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
              {whatWeDo.length > 0 && (
                <div>
                  <p className="flex items-center gap-2 border-b border-white/10 pb-2 text-[11px] font-semibold tracking-[0.14em] text-blue-300/90 uppercase">
                    <Compass
                      className="h-3.5 w-3.5 text-primary-blue"
                      aria-hidden="true"
                    />
                    What We Do
                  </p>
                  <ul className="mt-3 space-y-2">
                    {whatWeDo.map((point) => (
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

              {whatYouLearn.length > 0 && (
                <div>
                  <p className="flex items-center gap-2 border-b border-white/10 pb-2 text-[11px] font-semibold tracking-[0.14em] text-primary-yellow/95 uppercase">
                    <BookOpen
                      className="h-3.5 w-3.5 text-primary-yellow"
                      aria-hidden="true"
                    />
                    What You Will Learn
                  </p>
                  <ul className="mt-3 space-y-2">
                    {whatYouLearn.map((skill) => (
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

          {activities.length > 0 && (
            <div>
              <p className="flex items-center gap-2 border-b border-white/10 pb-2 text-[11px] font-semibold tracking-[0.14em] text-blue-300/90 uppercase">
                <Sparkles
                  className="h-3.5 w-3.5 text-blue-400"
                  aria-hidden="true"
                />
                Activities &amp; Experience
              </p>
              <ul className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {activities.map((activity) => (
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

          {(whoCanJoin || careerGrowth) && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              {whoCanJoin && (
                <div className="border-l-2 border-primary-blue/80 bg-white/[0.025] py-3 pl-4 pr-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-blue-300 uppercase">
                    <UserCheck
                      className="h-3.5 w-3.5 text-primary-blue"
                      aria-hidden="true"
                    />
                    Who Can Join?
                  </p>
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/75">
                    {whoCanJoin}
                  </p>
                </div>
              )}

              {careerGrowth && (
                <div className="border-l-2 border-primary-yellow/80 bg-white/[0.025] py-3 pl-4 pr-3">
                  <p className="flex items-center gap-1.5 text-[11px] font-semibold tracking-[0.14em] text-primary-yellow uppercase">
                    <Briefcase
                      className="h-3.5 w-3.5 text-primary-yellow"
                      aria-hidden="true"
                    />
                    Opportunities &amp; Career Growth
                  </p>
                  <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-white/75">
                    {careerGrowth}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

/** Native Top-Layer Mobile Bottom Sheet for inspecting any Committee */
function MobileCommitteeSheet({
  committee,
  committeeIndex,
  totalCommittees,
  isAuthenticated,
  isMember,
  onClose,
  onNavigate,
  onOpenPhoto,
}: {
  committee: Committee | null;
  committeeIndex: number;
  totalCommittees: number;
  isAuthenticated: boolean;
  isMember: boolean;
  onClose: () => void;
  onNavigate: (delta: -1 | 1) => void;
  onOpenPhoto: (person: LightboxPerson) => void;
}) {
  const router = useRouter();
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const bodyScrollRef = useRef<HTMLDivElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = "org-committee-sheet-title";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (committee && !dialog.open) {
      dialog.showModal();
    } else if (!committee && dialog.open) {
      dialog.close();
    }
  }, [committee]);

  // Reset sheet scroll to top whenever user steps to another committee
  const activeCommitteeId = committee?.id ?? null;
  useEffect(() => {
    if (activeCommitteeId && bodyScrollRef.current) {
      bodyScrollRef.current.scrollTop = 0;
    }
  }, [activeCommitteeId]);

  const isOutside = (
    event: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement
  ) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    pressedOutsideRef.current = isOutside(event, dialog);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pressedOutsideRef.current && isOutside(event, dialog)) {
      dialog.close();
    }
    pressedOutsideRef.current = false;
  };

  const canJoin = Boolean(committee?.accepting_members) && !isMember;

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-0 mt-auto w-full max-w-none max-h-[90dvh] border-0 bg-transparent p-0 text-white backdrop:bg-black/75 backdrop:backdrop-blur-md sm:m-auto sm:w-[calc(100vw-2rem)] sm:max-w-lg"
    >
      {committee && (
        <div className="flex max-h-[90dvh] flex-col overflow-hidden rounded-t-3xl border border-b-0 border-white/15 bg-[#050d24] shadow-[0_-20px_60px_rgba(2,4,10,0.85)] sm:rounded-2xl sm:border-b">
          {/* Drag Handle Cue (mobile) */}
          <div
            aria-hidden="true"
            className="flex justify-center pt-2.5 pb-1 sm:hidden"
          >
            <span className="h-1 w-10 rounded-full bg-white/20" />
          </div>

          {/* Sticky Sheet Header */}
          <div className="flex items-center justify-between gap-3 border-b border-white/10 px-5 py-3.5">
            <div className="flex min-w-0 items-center gap-3">
              <span
                aria-hidden="true"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-primary-blue/70 bg-primary-blue/20 text-blue-200"
              >
                {createElement(getCommitteeIcon(committee), {
                  className: "h-4 w-4",
                })}
              </span>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1
                    id={titleId}
                    className="truncate text-lg font-bold leading-tight text-white"
                  >
                    {committee.name}
                  </h1>
                  {committee.accepting_members && (
                    <span
                      title="Accepting applications"
                      className="h-2 w-2 shrink-0 rounded-full bg-emerald-400"
                    />
                  )}
                </div>
                {committee.full_name &&
                  committee.full_name.trim().toLowerCase() !==
                    committee.name.trim().toLowerCase() && (
                    <p className="truncate text-xs text-white/55">
                      {committee.full_name}
                    </p>
                  )}
              </div>
            </div>

            <button
              type="button"
              onClick={() => dialogRef.current?.close()}
              aria-label="Close committee details"
              className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition hover:bg-white/15 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {/* Scrollable Sheet Body */}
          <div
            ref={bodyScrollRef}
            className="flex-1 overflow-y-auto px-5 py-5"
          >
            {/* Committee Leadership: side-by-side for 1 Vice, Head -> Vice Heads grid for 2+ */}
            {(() => {
              const viceHeads = getCommitteeViceHeads(committee);
              if (viceHeads.length >= 2) {
                return (
                  <div className="flex flex-col items-center">
                    <div className="w-full">
                      <OrgPersonCard
                        featured
                        name={
                          committee.head_name?.trim() ||
                          `${committee.name} Head`
                        }
                        roleTitle={`Head of ${committee.name}`}
                        subtitle={
                          committee.head_name?.trim()
                            ? "Committee Leadership"
                            : "Editable in Admin Settings"
                        }
                        avatarUrl={committee.head_avatar_url}
                        linkedinUrl={committee.head_linkedin_url}
                        isPlaceholder={!committee.head_name?.trim()}
                        onOpenPhoto={onOpenPhoto}
                      />
                    </div>
                    <div
                      aria-hidden="true"
                      className="flex flex-col items-center"
                    >
                      <span className="-mt-1 h-2 w-2 rounded-full border border-primary-blue bg-[#050d24]" />
                      <span className="h-4 w-px bg-primary-blue/70" />
                    </div>
                    <div className="grid w-full grid-cols-2 gap-3">
                      {viceHeads.map((vice, idx) => (
                        <MobileLeaderPortraitCard
                          key={`${vice.name}-${idx}`}
                          name={vice.name || `${committee.name} Vice Head`}
                          roleLabel="Vice Head"
                          roleTitle={`Vice Head of ${committee.name}`}
                          avatarUrl={vice.avatar_url}
                          linkedinUrl={vice.linkedin_url}
                          isPlaceholder={!vice.name}
                          onOpenPhoto={onOpenPhoto}
                        />
                      ))}
                    </div>
                  </div>
                );
              }

              const singleVice = viceHeads[0] ?? null;
              return (
                <div className="grid grid-cols-2 gap-3">
                  <MobileLeaderPortraitCard
                    name={
                      committee.head_name?.trim() || `${committee.name} Head`
                    }
                    roleLabel="Head"
                    roleTitle={`Head of ${committee.name}`}
                    avatarUrl={committee.head_avatar_url}
                    linkedinUrl={committee.head_linkedin_url}
                    isPlaceholder={!committee.head_name?.trim()}
                    onOpenPhoto={onOpenPhoto}
                  />
                  <MobileLeaderPortraitCard
                    name={singleVice?.name || `${committee.name} Vice Head`}
                    roleLabel="Vice Head"
                    roleTitle={`Vice Head of ${committee.name}`}
                    avatarUrl={singleVice?.avatar_url}
                    linkedinUrl={singleVice?.linkedin_url}
                    isPlaceholder={!singleVice?.name}
                    onOpenPhoto={onOpenPhoto}
                  />
                </div>
              );
            })()}

            <div className="mt-6 border-t border-white/10 pt-5">
              <CommitteeDetailsBody committee={committee} />
            </div>
          </div>

          {/* Sticky Bottom Thumb Action Bar */}
          <div className="flex items-center justify-between gap-3 border-t border-white/10 bg-[#030818]/95 px-5 pt-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            {totalCommittees > 1 ? (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => onNavigate(-1)}
                  aria-label="Previous committee"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-white/80 transition hover:border-primary-blue/60 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                >
                  <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                </button>
                <span className="min-w-[44px] text-center text-[11px] font-medium tabular-nums text-white/55">
                  {committeeIndex + 1}/{totalCommittees}
                </span>
                <button
                  type="button"
                  onClick={() => onNavigate(1)}
                  aria-label="Next committee"
                  className="inline-flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl border border-white/15 bg-white/[0.04] text-white/80 transition hover:border-primary-blue/60 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                >
                  <ChevronRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            ) : (
              <span />
            )}

            <button
              type="button"
              disabled={!canJoin}
              onClick={() => {
                const targetJoinPath = `/join?committee=${encodeURIComponent(committee.id)}`;
                dialogRef.current?.close();
                router.push(
                  isAuthenticated
                    ? targetJoinPath
                    : `/create-account?next=${encodeURIComponent(targetJoinPath)}&reason=team`
                );
              }}
              className="inline-flex h-11 flex-1 cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-yellow-cta px-4 text-sm font-bold text-[#02040a] shadow-lg shadow-primary-yellow/15 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow disabled:cursor-not-allowed disabled:opacity-55"
            >
              {!committee.accepting_members
                ? "Applications Closed"
                : isMember
                  ? "Already a Member"
                  : `Join ${committee.name}`}
              {canJoin && (
                <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      )}
    </dialog>
  );
}

/** Native Top-Layer Portrait Lightbox (stacks cleanly above both page & mobile sheet) */
function PortraitLightboxDialog({
  person,
  onClose,
}: {
  person: LightboxPerson | null;
  onClose: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const pressedOutsideRef = useRef(false);
  const titleId = "org-portrait-lightbox-title";

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (person && !dialog.open) {
      dialog.showModal();
    } else if (!person && dialog.open) {
      dialog.close();
    }
  }, [person]);

  const isOutside = (
    event: React.PointerEvent<HTMLDialogElement>,
    dialog: HTMLDialogElement
  ) => {
    const rect = dialog.getBoundingClientRect();
    return (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    );
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    pressedOutsideRef.current = isOutside(event, dialog);
  };

  const handlePointerUp = (event: React.PointerEvent<HTMLDialogElement>) => {
    if ("closedBy" in HTMLDialogElement.prototype) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (pressedOutsideRef.current && isOutside(event, dialog)) {
      dialog.close();
    }
    pressedOutsideRef.current = false;
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={() => {
        if (dialogRef.current) dialogRef.current.returnValue = "";
        onClose();
      }}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      {...({ closedby: "any" } as Record<string, string>)}
      className="m-auto w-[calc(100vw-2rem)] max-w-md border-0 bg-transparent p-0 text-white backdrop:bg-black/85 backdrop:backdrop-blur-md"
    >
      {person && (
        <div className="relative overflow-hidden rounded-2xl border border-white/15 bg-[#060f28]/95 shadow-[0_28px_80px_rgba(2,4,10,0.85)]">
          <button
            type="button"
            onClick={() => dialogRef.current?.close()}
            aria-label="Close photo preview"
            className="absolute right-3 top-3 z-20 inline-flex h-10 w-10 cursor-pointer items-center justify-center rounded-full border border-white/25 bg-black/65 text-white backdrop-blur-md transition hover:bg-black/85 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>

          <div className="flex items-center justify-center bg-[#020612]">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={person.avatarUrl}
              alt={person.name}
              className="max-h-[65vh] w-full object-contain"
            />
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-5 py-4">
            <div className="min-w-0">
              <p className="border-l-2 border-primary-yellow pl-2.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-primary-yellow">
                {person.roleTitle}
              </p>
              <h1
                id={titleId}
                className="mt-1 truncate text-lg font-bold text-white"
              >
                {person.name}
              </h1>
              {person.subtitle && (
                <p className="mt-0.5 truncate text-xs text-white/55">
                  {person.subtitle}
                </p>
              )}
            </div>

            {person.linkedinUrl && (
              <a
                href={person.linkedinUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${person.name} LinkedIn`}
                className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-xl border border-primary-blue/50 bg-primary-blue/15 px-3.5 text-xs font-semibold text-blue-200 transition hover:bg-primary-blue/25 hover:text-white"
              >
                <Linkedin className="h-4 w-4" aria-hidden="true" />
                LinkedIn
              </a>
            )}
          </div>
        </div>
      )}
    </dialog>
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
  const mobileShellRef = useRef<HTMLDivElement | null>(null);

  // Desktop split-workbench selection
  const [selectedCommitteeId, setSelectedCommitteeId] = useState<string | null>(
    null
  );
  // Mobile app-style view state (Executive Board first, Committees second + bottom sheet)
  const [mobileTab, setMobileTab] = useState<"board" | "committees">("board");
  const [mobileSheetCommitteeId, setMobileSheetCommitteeId] = useState<
    string | null
  >(null);
  const [lightboxPerson, setLightboxPerson] = useState<LightboxPerson | null>(
    null
  );

  const selectedCommittee =
    committees.find((c) => c.id === selectedCommitteeId) ?? null;

  const mobileSheetIndex = mobileSheetCommitteeId
    ? committees.findIndex((c) => c.id === mobileSheetCommitteeId)
    : -1;
  const mobileSheetCommittee =
    mobileSheetIndex >= 0 ? committees[mobileSheetIndex] : null;

  // Resolve Chairman + canonical Executive Board officers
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

  const canJoinSelected =
    Boolean(selectedCommittee?.accepting_members) && !isMember;

  const switchMobileTab = (nextTab: "board" | "committees", scrollToTop = false) => {
    setMobileTab(nextTab);
    if (scrollToTop && mobileShellRef.current) {
      mobileShellRef.current.scrollIntoView({
        behavior: reducedMotion ? "auto" : "smooth",
        block: "start",
      });
    }
  };

  const handleStepMobileCommittee = (delta: -1 | 1) => {
    if (committees.length === 0 || mobileSheetIndex < 0) return;
    const nextIdx =
      (mobileSheetIndex + delta + committees.length) % committees.length;
    setMobileSheetCommitteeId(committees[nextIdx].id);
  };

  const openJoinTeam = () => {
    if (isMember) {
      router.push("/profile?tab=membership");
      return;
    }
    router.push(
      isAuthenticated ? "/join" : "/create-account?next=/join&reason=team"
    );
  };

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

        {/* ══════════════════════════════════════════════════════════════════
            MOBILE & TABLET (< lg): Native App-Style Hierarchy
            1. Hairline Tabs: Executive Board (default) | Committees (count)
            2. Executive Board shown FIRST + inviting Explore Committees CTA
            3. 2-Column Committee Grid -> Native Top-Layer Bottom Sheet
           ══════════════════════════════════════════════════════════════════ */}
        <div
          ref={mobileShellRef}
          className="mt-8 scroll-mt-24 overflow-hidden rounded-2xl border border-white/12 bg-[#040a1d]/85 shadow-[0_24px_60px_rgba(2,4,10,0.55)] backdrop-blur-xl lg:hidden"
        >
          {/* Hairline Tab Rail */}
          <div
            role="tablist"
            aria-label="Organization views"
            className="grid grid-cols-2 border-b border-white/12 bg-[#030818]/90"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "board"}
              onClick={() => switchMobileTab("board")}
              className={`relative flex min-h-[50px] cursor-pointer items-center justify-center gap-2 px-3 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-blue sm:text-sm ${
                mobileTab === "board"
                  ? "text-white after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:bg-primary-blue"
                  : "text-white/55 hover:text-white/85"
              }`}
            >
              <span>Executive Board</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={mobileTab === "committees"}
              onClick={() => switchMobileTab("committees")}
              className={`relative flex min-h-[50px] cursor-pointer items-center justify-center gap-2 px-3 text-xs font-semibold tracking-wide transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary-blue sm:text-sm ${
                mobileTab === "committees"
                  ? "text-white after:absolute after:inset-x-4 after:bottom-0 after:h-0.5 after:bg-primary-blue"
                  : "text-white/55 hover:text-white/85"
              }`}
            >
              <span>Committees</span>
              <span
                className={`text-[11px] font-medium tabular-nums ${
                  mobileTab === "committees"
                    ? "text-blue-300"
                    : "text-white/40"
                }`}
              >
                {committees.length}
              </span>
            </button>
          </div>

          {/* Active Tab Content Canvas */}
          <div className="bg-[radial-gradient(rgba(148,163,184,0.1)_1px,transparent_1px)] [background-size:20px_20px] p-4 sm:p-6">
            <AnimatePresence mode="wait" initial={false}>
              {mobileTab === "board" ? (
                <motion.div
                  key="mobile-board"
                  role="tabpanel"
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: -16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: -16 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2, ease: "easeOut" }}
                  className="flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.16em] text-blue-300/85 uppercase">
                        Executive Board
                      </p>
                      <p className="mt-0.5 text-xs text-white/50">
                        Chairman &amp; {totalOfficers} Officers · Tap a photo to
                        enlarge
                      </p>
                    </div>
                  </div>

                  {/* Chairman Root Node */}
                  <div className="mt-5 flex flex-col items-center">
                    <OrgPersonCard
                      featured
                      name={chairmanLeader?.full_name || "Chairman"}
                      roleTitle={
                        chairmanLeader?.role_title || "Branch Chairman"
                      }
                      subtitle={`${totalOfficers} Executive Officers · ${committees.length} Committees`}
                      avatarUrl={chairmanLeader?.avatar_url}
                      linkedinUrl={chairmanLeader?.linkedin_url}
                      isPlaceholder={!chairmanLeader}
                      onOpenPhoto={setLightboxPerson}
                    />

                    {/* Crisp Vertical Connector */}
                    <div
                      aria-hidden="true"
                      className="flex flex-col items-center"
                    >
                      <span className="-mt-1 h-2 w-2 rounded-full border border-primary-blue bg-[#040a1d]" />
                      <span className="h-6 w-px bg-primary-blue/70" />
                    </div>

                    {/* Executive Officers Stack / 2-col on sm */}
                    <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-2">
                      {executiveSlotEntries.map(({ slot, leader }) => (
                        <OrgPersonCard
                          key={slot.slotKey}
                          name={leader?.full_name || slot.defaultRoleTitle}
                          roleTitle={
                            leader?.role_title || slot.defaultRoleTitle
                          }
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

                  {/* Inviting Transition Card to Explore Committees */}
                  <div className="mt-6 rounded-xl border border-primary-blue/40 bg-gradient-to-br from-[#091842]/90 via-[#061130]/90 to-[#040a1d]/95 p-5 shadow-[0_14px_36px_rgba(2,4,10,0.5)]">
                    <div className="flex items-center gap-2.5">
                      <span
                        aria-hidden="true"
                        className="h-px w-6 bg-primary-yellow"
                      />
                      <p className="text-[11px] font-semibold tracking-[0.16em] text-primary-yellow uppercase">
                        {committees.length} Active Committees
                      </p>
                    </div>
                    <h3 className="mt-2 text-lg font-bold leading-snug text-white">
                      Find the Right Committee for You
                    </h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-white/70">
                      Meet our committee heads, discover what you&apos;ll learn
                      and build, and pick the team you want to join.
                    </p>
                    <button
                      type="button"
                      onClick={() => switchMobileTab("committees", true)}
                      className="mt-4 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center gap-2 rounded-xl bg-gradient-yellow-cta px-4 text-sm font-bold text-[#02040a] shadow-lg shadow-primary-yellow/15 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow"
                    >
                      <span>Explore Our Committees</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </motion.div>
              ) : (
                <motion.div
                  key="mobile-committees"
                  role="tabpanel"
                  initial={reducedMotion ? { opacity: 1 } : { opacity: 0, x: 16 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={reducedMotion ? { opacity: 0 } : { opacity: 0, x: 16 }}
                  transition={{ duration: reducedMotion ? 0 : 0.2, ease: "easeOut" }}
                  className="flex flex-col"
                >
                  <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-3.5">
                    <div>
                      <p className="text-[11px] font-semibold tracking-[0.16em] text-blue-300/85 uppercase">
                        Committees Directory
                      </p>
                      <p className="mt-0.5 text-xs text-white/50">
                        Tap any committee to view its Head, Vice Head &amp;
                        tracks
                      </p>
                    </div>
                  </div>

                  {/* App-Style 2-Column Committee Tile Grid */}
                  <div
                    role="list"
                    aria-label="IEEE SVU SB Committees"
                    className="mt-4 grid grid-cols-2 gap-3"
                  >
                    {committees.map((committee) => {
                      const displayName =
                        committee.full_name?.trim() || committee.name;
                      const CommitteeIcon = getCommitteeIcon(committee);

                      return (
                        <button
                          key={committee.id}
                          type="button"
                          role="listitem"
                          onClick={() =>
                            setMobileSheetCommitteeId(committee.id)
                          }
                          className="group flex min-h-[112px] cursor-pointer flex-col justify-between rounded-xl border border-white/12 bg-[#060f28]/85 p-3.5 text-left shadow-[0_8px_24px_rgba(2,4,10,0.4)] transition hover:border-primary-blue/60 hover:bg-[#08163a] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                        >
                          <div className="flex w-full items-start justify-between gap-2">
                            <span
                              aria-hidden="true"
                              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#3a558c]/60 bg-[#14224a]/85 text-[#7ea6ff] transition-colors group-hover:border-primary-blue/80 group-hover:text-blue-200"
                            >
                              <CommitteeIcon className="h-4 w-4" />
                            </span>

                            <div className="flex items-center gap-1.5 pt-1">
                              {committee.accepting_members && (
                                <span
                                  title="Accepting applications"
                                  className="h-2 w-2 rounded-full bg-emerald-400"
                                />
                              )}
                              <ChevronRight
                                className="h-4 w-4 text-white/35 transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-blue-300"
                                aria-hidden="true"
                              />
                            </div>
                          </div>

                          <div className="mt-3 min-w-0">
                            <p className="truncate text-sm font-bold text-white">
                              {committee.name}
                            </p>
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-white/55">
                              {displayName}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Direct Join Team Action */}
                  <div className="mt-5 border-t border-white/10 pt-4">
                    <button
                      type="button"
                      onClick={openJoinTeam}
                      className="flex min-h-[46px] w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-white/[0.04] px-4 text-xs font-semibold text-white transition hover:border-primary-blue/60 hover:bg-primary-blue/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                    >
                      <span>
                        {isMember
                          ? "View My Membership"
                          : "Apply to Join a Committee"}
                      </span>
                      <ArrowUpRight
                        className="h-4 w-4 text-primary-yellow"
                        aria-hidden="true"
                      />
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>

        {/* ══════════════════════════════════════════════════════════════════
            DESKTOP (lg+): Split Org-Chart Workbench
           ══════════════════════════════════════════════════════════════════ */}
        <div className="mt-10 hidden overflow-hidden rounded-2xl border border-white/12 bg-[#040a1d]/80 shadow-[0_24px_60px_rgba(2,4,10,0.55)] backdrop-blur-xl lg:grid lg:grid-cols-[300px_minmax(0,1fr)]">
          {/* LEFT PANEL: Committees Directory */}
          <aside className="flex flex-col border-r border-white/10 bg-[#030818]/90">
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
              className="flex max-h-[640px] flex-col divide-y divide-white/[0.06] overflow-y-auto"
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
                onClick={openJoinTeam}
                className="flex w-full cursor-pointer items-center justify-between rounded-xl border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-semibold text-white transition hover:border-primary-blue/60 hover:bg-primary-blue/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
              >
                <span>Apply to Join a Committee</span>
                <ArrowUpRight
                  className="h-4 w-4 text-primary-yellow"
                  aria-hidden="true"
                />
              </button>
            </div>
          </aside>

          {/* RIGHT CANVAS: Dot-Grid Org Chart */}
          <div className="relative flex min-h-[540px] flex-col bg-[radial-gradient(rgba(148,163,184,0.12)_1px,transparent_1px)] [background-size:20px_20px] p-10">
            <AnimatePresence mode="wait">
              {selectedCommittee ? (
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

                  {/* Committee Leadership: side-by-side for 1 Vice, Head -> Vice Heads grid for 2+ */}
                  {(() => {
                    const viceHeads = getCommitteeViceHeads(selectedCommittee);
                    if (viceHeads.length >= 2) {
                      return (
                        <div className="mt-7 flex flex-col items-center">
                          <OrgPersonCard
                            featured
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
                          <div
                            aria-hidden="true"
                            className="flex flex-col items-center"
                          >
                            <span className="-mt-1 h-2 w-2 rounded-full border border-primary-blue bg-[#040a1d]" />
                            <span className="h-6 w-px bg-primary-blue/70" />
                          </div>
                          <div
                            aria-hidden="true"
                            className="relative h-5 w-full"
                          >
                            <span className="absolute left-1/4 right-1/4 top-0 h-px bg-white/20" />
                            <span className="absolute left-1/4 top-0 h-5 w-px bg-white/20" />
                            <span className="absolute right-1/4 top-0 h-5 w-px bg-white/20" />
                          </div>
                          <div className="grid w-full grid-cols-2 gap-4">
                            {viceHeads.map((vice, idx) => (
                              <OrgPersonCard
                                key={`${vice.name}-${idx}`}
                                name={
                                  vice.name ||
                                  `${selectedCommittee.name} Vice Head`
                                }
                                roleTitle={`Vice Head of ${selectedCommittee.name}`}
                                subtitle={
                                  vice.name
                                    ? "Committee Operations"
                                    : "Profile photo & name editable in Admin Settings"
                                }
                                avatarUrl={vice.avatar_url}
                                linkedinUrl={vice.linkedin_url}
                                isPlaceholder={!vice.name}
                                onOpenPhoto={setLightboxPerson}
                              />
                            ))}
                          </div>
                        </div>
                      );
                    }

                    const singleVice = viceHeads[0] ?? null;
                    return (
                      <div className="mt-7 grid w-full grid-cols-2 gap-4">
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
                            singleVice?.name ||
                            `${selectedCommittee.name} Vice Head`
                          }
                          roleTitle={`Vice Head of ${selectedCommittee.name}`}
                          subtitle={
                            singleVice?.name
                              ? "Committee Operations"
                              : "Profile photo & name editable in Admin Settings"
                          }
                          avatarUrl={singleVice?.avatar_url}
                          linkedinUrl={singleVice?.linkedin_url}
                          isPlaceholder={!singleVice?.name}
                          onOpenPhoto={setLightboxPerson}
                        />
                      </div>
                    );
                  })()}

                  {/* Committee Details, Stats & Structured Sections */}
                  <div className="mt-8 border-t border-white/10 pt-6">
                    <CommitteeDetailsBody committee={selectedCommittee} />
                  </div>
                </motion.div>
              ) : (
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
                          Branch Chairman &amp; {totalOfficers} Executive
                          Officers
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
                        roleTitle={
                          chairmanLeader?.role_title || "Branch Chairman"
                        }
                        subtitle={`${totalOfficers} Executive Officers · ${committees.length} Committees`}
                        avatarUrl={chairmanLeader?.avatar_url}
                        linkedinUrl={chairmanLeader?.linkedin_url}
                        isPlaceholder={!chairmanLeader}
                        onOpenPhoto={setLightboxPerson}
                      />

                      {/* Orthogonal Connector Stem -> Bus */}
                      <div
                        aria-hidden="true"
                        className="flex flex-col items-center"
                      >
                        <span className="-mt-1 h-2 w-2 rounded-full border border-primary-blue bg-[#040a1d]" />
                        <span className="h-8 w-px bg-primary-blue/70" />
                      </div>

                      <div
                        aria-hidden="true"
                        className="relative h-6 w-full max-w-[760px]"
                      >
                        <span className="absolute left-1/4 right-1/4 top-0 h-px bg-white/20" />
                        <span className="absolute left-1/4 top-0 h-6 w-px bg-white/20" />
                        <span className="absolute right-1/4 top-0 h-6 w-px bg-white/20" />
                      </div>

                      {/* Tier 2: Executive Officers Grid */}
                      <div className="grid w-full max-w-[760px] grid-cols-2 gap-4">
                        {executiveSlotEntries.map(({ slot, leader }) => (
                          <OrgPersonCard
                            key={slot.slotKey}
                            name={leader?.full_name || slot.defaultRoleTitle}
                            roleTitle={
                              leader?.role_title || slot.defaultRoleTitle
                            }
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

                  <p className="mt-8 border-t border-white/10 pt-4 text-center text-xs text-white/45">
                    Select any committee from the directory to view its Head,
                    Vice Head, and apply to join.
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Native Top-Layer Mobile Committee Bottom Sheet */}
      <MobileCommitteeSheet
        committee={mobileSheetCommittee}
        committeeIndex={mobileSheetIndex}
        totalCommittees={committees.length}
        isAuthenticated={isAuthenticated}
        isMember={isMember}
        onClose={() => setMobileSheetCommitteeId(null)}
        onNavigate={handleStepMobileCommittee}
        onOpenPhoto={setLightboxPerson}
      />

      {/* Native Top-Layer Portrait Lightbox (stacks cleanly above both page & sheet) */}
      <PortraitLightboxDialog
        person={lightboxPerson}
        onClose={() => setLightboxPerson(null)}
      />
    </section>
  );
}
