"use client";

import Image from "next/image";
import { useState, type JSX } from "react";
import { Crown, Cpu, Globe, FileText, Users } from "lucide-react";
import { CommitteeDetailsDrawer } from "@/components/about/CommitteeDetailsDrawer";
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
  Icon: typeof Cpu;
}

const EXECUTIVE_SLOTS: ExecutiveSlotDef[] = [
  {
    slotKey: "vice_technical",
    defaultRoleTitle: "Vice Technical",
    matchPattern: /vice[\s-]*(?:chair\s*)?tech(?!.*non)/i,
    Icon: Cpu,
  },
  {
    slotKey: "vice_non_technical",
    defaultRoleTitle: "Vice Non-Technical",
    matchPattern: /non[\s-]*tech/i,
    Icon: Users,
  },
  {
    slotKey: "web_master",
    defaultRoleTitle: "Web Master",
    matchPattern: /web\s*master/i,
    Icon: Globe,
  },
  {
    slotKey: "secretary",
    defaultRoleTitle: "Secretary",
    matchPattern: /secretar/i,
    Icon: FileText,
  },
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getSafeExternalUrl(url: string | null | undefined): string | null {
  const trimmed = url?.trim();
  if (!trimmed) return null;
  return /^https?:\/\//i.test(trimmed) ? trimmed : null;
}

function LeaderNode({
  leader,
  fallbackRoleTitle,
  FallbackIcon,
  isChairman = false,
}: {
  leader: BoardLeader | null;
  fallbackRoleTitle: string;
  FallbackIcon: typeof Crown;
  isChairman?: boolean;
}) {
  const sizeClass = isChairman
    ? "h-28 w-28 md:h-40 md:w-40 lg:h-48 lg:w-48"
    : "h-20 w-20 md:h-28 md:w-28 lg:h-32 lg:w-32";

  const hasPhoto = Boolean(leader?.avatar_url?.trim());

  const avatar = (
    <span className="relative inline-flex">
      <span
        className={`absolute -inset-1 rounded-full border shadow-lg transition-all duration-200 ${
          leader
            ? "border-primary-blue shadow-primary-blue/50 group-hover:border-primary-yellow group-hover:shadow-primary-yellow/60"
            : "border-primary-blue/45 shadow-primary-blue/25 group-hover:border-primary-blue/80"
        }`}
      />
      {leader && hasPhoto ? (
        <Image
          src={leader.avatar_url!}
          alt={`${leader.full_name} portrait`}
          width={224}
          height={224}
          unoptimized
          className={`relative z-10 rounded-full border-2 border-primary-blue object-cover ${sizeClass}`}
        />
      ) : leader ? (
        <span
          aria-hidden="true"
          className={`relative z-10 flex items-center justify-center rounded-full border-2 border-primary-blue bg-[#081538] font-bold text-white/95 ${
            isChairman ? "text-2xl md:text-4xl" : "text-xl md:text-2xl"
          } ${sizeClass}`}
        >
          {getInitials(leader.full_name)}
        </span>
      ) : (
        <span
          aria-hidden="true"
          className={`relative z-10 flex items-center justify-center rounded-full border border-dashed border-primary-blue/55 bg-[#06112e]/90 text-blue-300/80 ${sizeClass}`}
        >
          <FallbackIcon
            className={isChairman ? "h-10 w-10 md:h-12 md:w-12" : "h-7 w-7 md:h-9 md:w-9"}
          />
        </span>
      )}
    </span>
  );

  const linkedin = getSafeExternalUrl(leader?.linkedin_url);

  return (
    <article className="group flex flex-col items-center text-center">
      {linkedin && leader ? (
        <a
          href={linkedin}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${leader.full_name} LinkedIn profile`}
          className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
        >
          {avatar}
        </a>
      ) : (
        avatar
      )}

      {leader ? (
        <>
          <h3
            className={`mt-3 font-semibold leading-tight text-white ${
              isChairman
                ? "text-lg md:text-2xl lg:text-3xl"
                : "text-sm md:text-base lg:text-lg"
            }`}
          >
            {leader.full_name}
          </h3>
          <p
            className={`mt-1 font-medium text-primary-blue ${
              isChairman
                ? "text-sm md:text-lg lg:text-xl"
                : "text-xs md:text-sm lg:text-base"
            }`}
          >
            {leader.role_title}
          </p>
        </>
      ) : (
        <>
          <h3
            className={`mt-3 font-semibold leading-tight text-white/90 ${
              isChairman
                ? "text-lg md:text-2xl lg:text-3xl"
                : "text-sm md:text-base lg:text-lg"
            }`}
          >
            {fallbackRoleTitle}
          </h3>
          <p className="mt-1 text-xs font-medium text-white/45">
            {isChairman ? "Branch Leadership" : "Executive Board"}
          </p>
        </>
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
  const [selectedCommitteeId, setSelectedCommitteeId] = useState<string | null>(
    null
  );

  const selectedCommittee =
    committees.find((c) => c.id === selectedCommitteeId) ?? null;

  // Resolve Chairman + the 4 canonical Executive Board slots:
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

  // Any additional executive officers beyond the 4 canonical slots
  const extraExecutives = leaders.filter(
    (l) => !usedIds.has(l.id) && l.tier !== "chairman"
  );

  const totalExecCount = executiveSlotEntries.length + extraExecutives.length;
  const showDesktopTree = committees.length >= 2 && committees.length <= 12;

  return (
    <>
      <section className="relative overflow-hidden bg-gradient-main px-4 pb-16 pt-12 text-white md:px-6 md:pb-20 md:pt-14 lg:px-0">
        <div className="relative z-10 mx-auto w-full max-w-6xl">
          <header className="text-center">
            <h2 className="text-3xl font-extrabold leading-tight text-white md:text-4xl lg:text-5xl">
              {content.architecture_title}
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-white/70 md:mt-3 md:text-sm lg:text-base">
              {content.architecture_subtitle}
            </p>
          </header>

          {/* Tier 1: Chairman */}
          <div className="mt-10 flex flex-col items-center md:mt-12 lg:mt-14">
            <LeaderNode
              leader={chairmanLeader}
              fallbackRoleTitle="Chairman"
              FallbackIcon={Crown}
              isChairman
            />

            {/* Spine from Chairman -> 4 Executive Officers */}
            <div className="mt-6 flex flex-col items-center md:mt-7 lg:mt-8">
              <span className="h-1.5 w-1.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
              <span className="h-10 w-px bg-primary-blue md:h-12" />
              <span className="h-1.5 w-1.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
            </div>

            {/* Tier 2: Vice Technical | Vice Non-Technical | Web Master | Secretary */}
            <div className="mt-6 w-full">
              <div className="mx-auto w-full max-w-5xl">
                {totalExecCount <= 5 && (
                  <div className="relative hidden h-9 lg:block">
                    <span
                      className="absolute top-0 h-px bg-primary-blue"
                      style={{
                        left: `${100 / (totalExecCount * 2)}%`,
                        right: `${100 / (totalExecCount * 2)}%`,
                      }}
                    />
                    <div
                      className="grid"
                      style={{
                        gridTemplateColumns: `repeat(${totalExecCount}, minmax(0, 1fr))`,
                      }}
                    >
                      {Array.from({ length: totalExecCount }).map((_, idx) => (
                        <div
                          key={`exec-branch-${idx}`}
                          className="flex flex-col items-center"
                        >
                          <span className="h-8 w-px bg-primary-blue" />
                          <span className="h-2 w-2 -translate-y-0.5 rounded-full bg-primary-blue" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <div
                  className="mt-5 grid grid-cols-2 gap-6 sm:gap-8 lg:mt-7"
                  style={
                    totalExecCount <= 5
                      ? ({
                          ["--exec-cols" as string]: totalExecCount,
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  <div
                    className={`col-span-2 grid grid-cols-2 gap-6 sm:gap-8 ${
                      totalExecCount === 4
                        ? "lg:grid-cols-4"
                        : totalExecCount === 5
                          ? "lg:grid-cols-5"
                          : "lg:grid-cols-4"
                    }`}
                  >
                    {executiveSlotEntries.map(({ slot, leader }) => (
                      <LeaderNode
                        key={slot.slotKey}
                        leader={leader}
                        fallbackRoleTitle={slot.defaultRoleTitle}
                        FallbackIcon={slot.Icon}
                      />
                    ))}
                    {extraExecutives.map((leader) => (
                      <LeaderNode
                        key={leader.id}
                        leader={leader}
                        fallbackRoleTitle={leader.role_title}
                        FallbackIcon={Users}
                      />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Tier 3: Committees Tree */}
          {committees.length > 0 && (
            <div className="mt-12 md:mt-14">
              <div className="mb-5 flex flex-col items-center md:mb-6">
                <span className="h-1.5 w-1.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
                <span className="h-10 w-px bg-primary-blue md:h-12" />
                <span className="h-1.5 w-1.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
              </div>

              <div className="mx-auto w-full max-w-5xl">
                {showDesktopTree && (
                  <div className="relative hidden h-9 lg:block">
                    <span
                      className="absolute top-0 h-px bg-primary-blue"
                      style={{
                        left: `${100 / (committees.length * 2)}%`,
                        right: `${100 / (committees.length * 2)}%`,
                      }}
                    />
                    <div
                      className="grid"
                      style={{
                        gridTemplateColumns: `repeat(${committees.length}, minmax(0, 1fr))`,
                      }}
                    >
                      {committees.map((committee) => (
                        <div
                          key={`${committee.id}-line`}
                          className="flex flex-col items-center"
                        >
                          <span className="h-7 w-px bg-primary-blue" />
                          <span className="h-2 w-2 -translate-y-0.5 rounded-full bg-primary-blue" />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <ul
                  className={
                    showDesktopTree
                      ? "mt-4 grid grid-cols-3 gap-4 sm:grid-cols-5 lg:mt-6 lg:[grid-template-columns:repeat(var(--committee-cols),minmax(0,1fr))] lg:gap-4"
                      : "mt-6 flex flex-wrap items-start justify-center gap-6"
                  }
                  style={
                    showDesktopTree
                      ? ({
                          ["--committee-cols" as string]: committees.length,
                        } as React.CSSProperties)
                      : undefined
                  }
                >
                  {committees.map((committee) => {
                    const displayLabel = committee.full_name || committee.name;
                    const iconSrc =
                      committee.icon_url?.trim() || "/about/committees.svg";
                    return (
                      <li
                        key={committee.id}
                        className={
                          showDesktopTree
                            ? "min-w-0 text-center"
                            : "w-24 text-center"
                        }
                      >
                        <button
                          type="button"
                          className="group flex w-full cursor-pointer flex-col items-center rounded-lg border-0 bg-transparent p-0 text-white transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                          onClick={() => setSelectedCommitteeId(committee.id)}
                          aria-label={`Open ${displayLabel} committee details`}
                        >
                          <span className="relative flex h-12 w-12 items-center justify-center rounded-full md:h-14 md:w-14 lg:h-16 lg:w-16">
                            <span className="absolute -inset-0.5 rounded-full border border-primary-blue shadow-lg shadow-primary-blue/50 transition-all duration-200 group-hover:border-primary-yellow group-hover:shadow-primary-yellow/60" />
                            <Image
                              src={iconSrc}
                              alt={`${committee.name} committee icon`}
                              fill
                              sizes="64px"
                              unoptimized={iconSrc.startsWith("http")}
                              className="relative z-10 rounded-full object-cover"
                            />
                          </span>
                          <span className="mt-2 block w-full truncate text-xs font-medium uppercase tracking-tight text-white/90">
                            {committee.name}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </div>
            </div>
          )}
        </div>
      </section>

      <CommitteeDetailsDrawer
        committee={selectedCommittee}
        isMember={isMember}
        isAuthenticated={isAuthenticated}
        onClose={() => setSelectedCommitteeId(null)}
      />
    </>
  );
}
