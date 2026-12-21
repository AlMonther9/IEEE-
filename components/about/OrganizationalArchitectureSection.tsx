"use client";

import Image from "next/image";
import { useState, type JSX } from "react";
import { CommitteeDetailsDrawer } from "@/components/about/CommitteeDetailsDrawer";
import type {
  AboutPageContent,
  BoardLeader,
  Committee,
} from "@/types/database.types";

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

function LeaderAvatar({
  leader,
  sizeClass,
}: {
  leader: BoardLeader;
  sizeClass: string;
}) {
  const hasPhoto = Boolean(leader.avatar_url?.trim());

  const avatar = (
    <span className="relative inline-flex">
      <span className="absolute -inset-1 rounded-full border border-primary-blue shadow-lg shadow-primary-blue/50 transition-all duration-200 group-hover:border-primary-yellow group-hover:shadow-primary-yellow/60" />
      {hasPhoto ? (
        <Image
          src={leader.avatar_url!}
          alt={`${leader.full_name} portrait`}
          width={224}
          height={224}
          unoptimized
          className={`relative z-10 rounded-full border-2 border-primary-blue object-cover ${sizeClass}`}
        />
      ) : (
        <span
          aria-hidden="true"
          className={`relative z-10 flex items-center justify-center rounded-full border-2 border-primary-blue bg-[#081538] text-2xl font-bold text-white/90 md:text-3xl ${sizeClass}`}
        >
          {getInitials(leader.full_name)}
        </span>
      )}
    </span>
  );

  const linkedin = getSafeExternalUrl(leader.linkedin_url);
  if (linkedin) {
    return (
      <a
        href={linkedin}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${leader.full_name} LinkedIn profile`}
        className="inline-flex rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
      >
        {avatar}
      </a>
    );
  }

  return avatar;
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

  const chairmen = leaders.filter((l) => l.tier === "chairman");
  const executives = leaders.filter((l) => l.tier !== "chairman");
  const hasLeaders = chairmen.length > 0 || executives.length > 0;

  const executiveColsClass =
    executives.length <= 1
      ? "grid-cols-1 max-w-xs mx-auto"
      : executives.length === 2
        ? "grid-cols-2 max-w-2xl mx-auto"
        : executives.length === 4
          ? "grid-cols-2 md:grid-cols-4"
          : "grid-cols-2 sm:grid-cols-3";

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

          {/* Dynamic Executive Board Hierarchy */}
          {hasLeaders && (
            <div className="mt-10 flex flex-col items-center md:mt-12 lg:mt-14">
              {chairmen.length > 0 && (
                <div className="flex flex-wrap items-start justify-center gap-8">
                  {chairmen.map((leader) => (
                    <article
                      key={leader.id}
                      className="group flex flex-col items-center text-center"
                    >
                      <LeaderAvatar
                        leader={leader}
                        sizeClass="h-28 w-28 md:h-44 md:w-44 lg:h-56 lg:w-56"
                      />
                      <h3 className="mt-3 text-lg font-semibold leading-tight text-white md:text-2xl lg:text-3xl">
                        {leader.full_name}
                      </h3>
                      <p className="mt-1 text-sm font-medium text-primary-blue md:text-lg lg:text-2xl">
                        {leader.role_title}
                      </p>
                    </article>
                  ))}
                </div>
              )}

              {chairmen.length > 0 && executives.length > 0 && (
                <div className="mt-6 flex flex-col items-center md:mt-7 lg:mt-8">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
                  <span className="h-10 w-px bg-primary-blue md:h-12" />
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
                </div>
              )}

              {executives.length > 0 && (
                <div className="mt-6 w-full">
                  <div className="mx-auto w-full max-w-5xl">
                    {executives.length >= 2 && executives.length <= 4 && (
                      <div className="relative hidden h-7 sm:block md:h-9">
                        <span
                          className="absolute top-0 h-px bg-primary-blue"
                          style={{
                            left: `${100 / (executives.length * 2)}%`,
                            right: `${100 / (executives.length * 2)}%`,
                          }}
                        />
                        <div
                          className="grid"
                          style={{
                            gridTemplateColumns: `repeat(${executives.length}, minmax(0, 1fr))`,
                          }}
                        >
                          {executives.map((leader) => (
                            <div
                              key={`${leader.id}-branch`}
                              className="flex flex-col items-center"
                            >
                              <span className="h-6 w-px bg-primary-blue md:h-8" />
                              <span className="h-1.5 w-1.5 -translate-y-0.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    <div
                      className={`mt-5 grid gap-5 md:mt-8 md:gap-6 lg:gap-8 ${executiveColsClass}`}
                    >
                      {executives.map((leader) => (
                        <article
                          key={leader.id}
                          className="group flex flex-col items-center text-center"
                        >
                          <LeaderAvatar
                            leader={leader}
                            sizeClass="h-20 w-20 md:h-28 md:w-28 lg:h-36 lg:w-36"
                          />
                          <h3 className="mt-3 text-sm font-semibold leading-tight text-white md:text-lg lg:text-xl">
                            {leader.full_name}
                          </h3>
                          <p className="mt-1 text-xs font-medium text-primary-blue md:text-sm lg:text-lg">
                            {leader.role_title}
                          </p>
                        </article>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Dynamic Committees Tree */}
          {committees.length > 0 && (
            <div className="mt-12 md:mt-14">
              {hasLeaders && (
                <div className="mb-5 flex flex-col items-center md:mb-6">
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
                  <span className="h-10 w-px bg-primary-blue md:h-12" />
                  <span className="h-1.5 w-1.5 rounded-full bg-primary-blue md:h-2 md:w-2" />
                </div>
              )}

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
                          className="group flex w-full cursor-pointer flex-col items-center border-0 bg-transparent p-0 text-white transition-transform duration-200 hover:scale-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue rounded-lg"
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
